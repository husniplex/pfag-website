<?php
/**
 * PFAG member API
 *
 * Runs on PFAG's Namecheap hosting next to the PFAG App database. Only the new
 * website (on Vercel) calls it, with the shared secret in the X-PFAG-Key header.
 *
 * Public website:
 *   verify   { phone }                    -> is this phone a PFAG member?
 *   apply    { name, phone, ... }         -> save a membership application
 *   message  { name, phone, email, ... }  -> save a message for the PFAG team
 *
 * Staff area (the website checks who is signed in before calling these):
 *   staff_setup, staff_login, staff_get, staff_list, staff_save, staff_password
 *   inbox_list, inbox_get, inbox_status, inbox_reply, inbox_counts, apps_export
 *   upload_chunk, upload_read, upload_delete   (relay for files over 4 MB)
 *
 * The PFAG App's own tables are only ever read. Everything the website writes
 * goes into its own pfag_web_* tables.
 */
declare(strict_types=1);

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

$configFile = __DIR__ . '/config.php';
if (!is_file($configFile)) {
    respond(500, ['error' => 'Not configured']);
}
$config = require $configFile;

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['error' => 'POST only']);
}
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
if (!$https) {
    respond(403, ['error' => 'HTTPS required']);
}
$key = $_SERVER['HTTP_X_PFAG_KEY'] ?? '';
if (!is_string($key) || $config['api_key'] === 'CHANGE_ME' || !hash_equals((string) $config['api_key'], $key)) {
    respond(401, ['error' => 'Unauthorized']);
}

$action = (string) ($_GET['action'] ?? '');

/* ------------------------------------------------------------------------- */
/* Upload relay: the website can't receive files over ~4 MB in one request,   */
/* so it passes them here in pieces and reads the whole file back.            */
/* ------------------------------------------------------------------------- */

function uploadDir(): string
{
    $dir = __DIR__ . '/tmp';
    if (!is_dir($dir)) {
        mkdir($dir, 0700, true);
        file_put_contents($dir . '/.htaccess', "Require all denied\n");
    }
    return $dir;
}

function uploadPath(): string
{
    $id = (string) ($_GET['upload'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $id)) {
        respond(400, ['error' => 'Bad upload id']);
    }
    return uploadDir() . '/' . $id . '.part';
}

if ($action === 'upload_chunk') {
    $path = uploadPath();
    // Tidy up abandoned uploads older than a day.
    foreach (glob(uploadDir() . '/*.part') ?: [] as $old) {
        if (filemtime($old) < time() - 86400) @unlink($old);
    }
    $index = (int) ($_GET['index'] ?? -1);
    $max = (int) ($config['upload_max_mb'] ?? 100) * 1024 * 1024;
    $chunk = file_get_contents('php://input') ?: '';
    if ($index < 0 || $chunk === '') respond(400, ['error' => 'Empty chunk']);
    if ($index === 0 && is_file($path)) unlink($path);
    if ($index > 0 && !is_file($path)) respond(409, ['error' => 'Upload expired, please start again']);
    $size = is_file($path) ? filesize($path) : 0;
    if ($size + strlen($chunk) > $max) {
        @unlink($path);
        respond(413, ['error' => 'File is too large']);
    }
    file_put_contents($path, $chunk, FILE_APPEND | LOCK_EX);
    respond(200, ['ok' => true, 'size' => $size + strlen($chunk)]);
}

if ($action === 'upload_read') {
    $path = uploadPath();
    if (!is_file($path)) respond(404, ['error' => 'Not found']);
    header('Content-Type: application/octet-stream');
    header('Content-Length: ' . filesize($path));
    readfile($path);
    exit;
}

if ($action === 'upload_delete') {
    $path = uploadPath();
    if (is_file($path)) unlink($path);
    respond(200, ['ok' => true]);
}

/* ------------------------------------------------------------------------- */

$input = json_decode(file_get_contents('php://input') ?: '', true);
if (!is_array($input)) {
    respond(400, ['error' => 'Invalid JSON']);
}

/** Only allow plain identifiers for table and column names taken from config. */
function ident(?string $name): ?string
{
    if ($name === null) {
        return null;
    }
    if (!preg_match('/^[A-Za-z0-9_]{1,64}$/', $name)) {
        respond(500, ['error' => 'Bad identifier in config']);
    }
    return '`' . $name . '`';
}

/** Compare Ghana numbers by their last 9 digits, so 020..., +23320... and 23320... all match. */
function phoneKey(string $phone): string
{
    $digits = preg_replace('/\D+/', '', $phone) ?? '';
    return substr($digits, -9);
}

function str(array $in, string $key, int $max = 200): string
{
    return mb_substr(trim((string) ($in[$key] ?? '')), 0, $max);
}

try {
    $pdo = new PDO($config['db']['dsn'], $config['db']['user'], $config['db']['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    error_log('PFAG member API: DB connection failed: ' . $e->getMessage());
    respond(503, ['error' => 'Database unavailable']);
}

$T_APPS = ident($config['applications_table'] ?? 'pfag_web_applications');
$T_STAFF = '`pfag_web_staff`';
$T_MSGS = '`pfag_web_messages`';
$T_REPLIES = '`pfag_web_replies`';

function ensureAppsTable(PDO $pdo, string $t): void
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS $t (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        phone VARCHAR(40) NOT NULL,
        email VARCHAR(200) NULL,
        member_type VARCHAR(60) NULL,
        club VARCHAR(200) NULL,
        position VARCHAR(40) NULL,
        country VARCHAR(100) NULL,
        source VARCHAR(40) NULL,
        surname VARCHAR(100) NULL,
        first_name VARCHAR(100) NULL,
        date_of_birth DATE NULL,
        address VARCHAR(200) NULL,
        id_number VARCHAR(60) NULL,
        conditions_agreed TINYINT(1) NOT NULL DEFAULT 0,
        signature VARCHAR(200) NULL,
        signed_on DATE NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'new',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4");
}

/** Creates the staff, message and reply tables the first time they are needed. */
function ensureStaffTables(PDO $pdo, string $apps): void
{
    ensureAppsTable($pdo, $apps);
    $pdo->exec("CREATE TABLE IF NOT EXISTS `pfag_web_staff` (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(200) NOT NULL UNIQUE,
        name VARCHAR(120) NOT NULL,
        roles VARCHAR(100) NOT NULL DEFAULT '',
        password_hash VARCHAR(255) NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        must_change TINYINT(1) NOT NULL DEFAULT 1,
        session_version INT UNSIGNED NOT NULL DEFAULT 1,
        failed_logins INT UNSIGNED NOT NULL DEFAULT 0,
        locked_until DATETIME NULL,
        last_login DATETIME NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS `pfag_web_messages` (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        phone VARCHAR(40) NULL,
        email VARCHAR(200) NULL,
        is_member TINYINT(1) NOT NULL DEFAULT 0,
        member_found TINYINT(1) NOT NULL DEFAULT 0,
        topic VARCHAR(60) NULL,
        message TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'new',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4");
    $pdo->exec("CREATE TABLE IF NOT EXISTS `pfag_web_replies` (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        item_type VARCHAR(20) NOT NULL,
        item_id INT UNSIGNED NOT NULL,
        staff_id INT UNSIGNED NULL,
        staff_name VARCHAR(120) NULL,
        channel VARCHAR(20) NOT NULL,
        subject VARCHAR(200) NULL,
        body TEXT NOT NULL,
        delivered TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY item (item_type, item_id)
    ) CHARACTER SET utf8mb4");
}

function lookupMember(PDO $pdo, array $config, string $rawPhone): ?array
{
    $phone = phoneKey($rawPhone);
    if (strlen($phone) < 9) {
        return null;
    }
    $m = $config['members'];
    $cols = [ident($m['phone']) . ' AS phone'];
    if ($m['first_name']) $cols[] = ident($m['first_name']) . ' AS first_name';
    if ($m['member_type']) $cols[] = ident($m['member_type']) . ' AS member_type';
    $sql = 'SELECT ' . implode(', ', $cols) . ' FROM ' . ident($m['table'])
        . ' WHERE ' . ident($m['phone']) . ' LIKE :p';
    $params = [':p' => '%' . $phone];
    if ($m['active']) {
        $sql .= ' AND ' . ident($m['active']) . ' = :a';
        $params[':a'] = $m['active_value'];
    }
    $sql .= ' LIMIT 5';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    foreach ($stmt->fetchAll() as $row) {
        if (phoneKey((string) $row['phone']) === $phone) {
            return $row;
        }
    }
    return null;
}

const ROLES = ['admin', 'content', 'membership'];

function cleanRoles($roles): string
{
    $list = is_array($roles) ? $roles : explode(',', (string) $roles);
    return implode(',', array_values(array_intersect(ROLES, array_map('trim', $list))));
}

function publicStaff(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'email' => $row['email'],
        'name' => $row['name'],
        'roles' => $row['roles'] === '' ? [] : explode(',', $row['roles']),
        'active' => (bool) $row['active'],
        'mustChange' => (bool) $row['must_change'],
        'sessionVersion' => (int) $row['session_version'],
        'lastLogin' => $row['last_login'],
        'createdAt' => $row['created_at'],
    ];
}

function goodPassword(string $p): bool
{
    return strlen($p) >= 10 && strlen($p) <= 200;
}

/** Sends a plain-text email from the PFAG mailbox set in config.php. */
function sendMail(array $config, string $to, string $subject, string $body): bool
{
    $from = (string) ($config['mail']['from'] ?? '');
    if ($from === '' || !filter_var($to, FILTER_VALIDATE_EMAIL) || !filter_var($from, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $clean = static fn(string $s): string => trim(preg_replace('/[\r\n]+/', ' ', $s) ?? '');
    $fromName = $clean((string) ($config['mail']['from_name'] ?? 'PFAG'));
    $replyTo = (string) ($config['mail']['reply_to'] ?? $from);
    $headers = [
        'From: ' . mb_encode_mimeheader($fromName) . ' <' . $from . '>',
        'Reply-To: ' . (filter_var($replyTo, FILTER_VALIDATE_EMAIL) ? $replyTo : $from),
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    return mail($to, mb_encode_mimeheader($clean($subject)), $body, implode("\r\n", $headers), '-f' . $from);
}

/* ------------------------------------------------------------------------- */
/* Public website actions                                                     */
/* ------------------------------------------------------------------------- */

if ($action === 'verify') {
    $row = lookupMember($pdo, $config, (string) ($input['phone'] ?? ''));
    if (!$row) {
        respond(200, ['member' => false]);
    }
    respond(200, [
        'member' => true,
        'firstName' => isset($row['first_name']) ? (string) $row['first_name'] : null,
        'memberType' => isset($row['member_type']) ? (string) $row['member_type'] : null,
    ]);
}

if ($action === 'apply') {
    $fields = ['name', 'phone', 'email', 'memberType', 'club', 'position', 'country', 'source',
        // Full membership form (PFAG-Membership-Form.pdf)
        'surname', 'firstName', 'dob', 'address', 'idNumber', 'signature', 'signedOn'];
    $data = [];
    foreach ($fields as $f) {
        $data[$f] = str($input, $f);
    }
    if ($data['name'] === '' || strlen(phoneKey($data['phone'])) < 9) {
        respond(400, ['error' => 'Name and phone are required']);
    }
    ensureAppsTable($pdo, $T_APPS);
    $date = static fn(string $d): ?string => preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) ? $d : null;
    $stmt = $pdo->prepare("INSERT INTO $T_APPS (name, phone, email, member_type, club, position, country, source,
            surname, first_name, date_of_birth, address, id_number, conditions_agreed, signature, signed_on)
        VALUES (:name, :phone, :email, :memberType, :club, :position, :country, :source,
            :surname, :firstName, :dob, :address, :idNumber, :conditions, :signature, :signedOn)");
    $stmt->execute([
        ':name' => $data['name'], ':phone' => $data['phone'], ':email' => $data['email'] ?: null,
        ':memberType' => $data['memberType'] ?: null, ':club' => $data['club'] ?: null,
        ':position' => $data['position'] ?: null, ':country' => $data['country'] ?: null,
        ':source' => $data['source'] ?: 'website',
        ':surname' => $data['surname'] ?: null, ':firstName' => $data['firstName'] ?: null,
        ':dob' => $date($data['dob']), ':address' => $data['address'] ?: null,
        ':idNumber' => $data['idNumber'] ?: null, ':conditions' => !empty($input['conditionsAgreed']) ? 1 : 0,
        ':signature' => $data['signature'] ?: null, ':signedOn' => $date($data['signedOn']),
    ]);
    respond(201, ['ok' => true]);
}

if ($action === 'message') {
    $name = str($input, 'name');
    $phone = str($input, 'phone', 40);
    $email = str($input, 'email');
    $text = str($input, 'message', 4000);
    if ($name === '' || $text === '' || ($email === '' && strlen(phoneKey($phone)) < 9)) {
        respond(400, ['error' => 'Name, message and a phone number or email are required']);
    }
    ensureStaffTables($pdo, $T_APPS);
    $found = $phone !== '' && lookupMember($pdo, $config, $phone) !== null;
    $stmt = $pdo->prepare("INSERT INTO $T_MSGS (name, phone, email, is_member, member_found, topic, message)
        VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([$name, $phone ?: null, $email ?: null, !empty($input['isMember']) ? 1 : 0, $found ? 1 : 0,
        str($input, 'topic', 60) ?: null, $text]);
    respond(201, ['ok' => true]);
}

/* ------------------------------------------------------------------------- */
/* Staff accounts                                                             */
/* ------------------------------------------------------------------------- */

if (str_starts_with($action, 'staff_') || str_starts_with($action, 'inbox_') || $action === 'apps_export') {
    ensureStaffTables($pdo, $T_APPS);
}

if ($action === 'staff_setup') {
    // Creates the first administrator. Refused once any account exists.
    $count = (int) $pdo->query("SELECT COUNT(*) FROM $T_STAFF")->fetchColumn();
    if ($count > 0) respond(409, ['error' => 'Setup is already done']);
    $email = strtolower(str($input, 'email'));
    $name = str($input, 'name', 120);
    $password = (string) ($input['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $name === '' || !goodPassword($password)) {
        respond(400, ['error' => 'Enter a name, a valid email and a password of at least 10 characters']);
    }
    $pdo->prepare("INSERT INTO $T_STAFF (email, name, roles, password_hash, must_change) VALUES (?, ?, 'admin', ?, 0)")
        ->execute([$email, $name, password_hash($password, PASSWORD_DEFAULT)]);
    $row = $pdo->query("SELECT * FROM $T_STAFF WHERE id = " . (int) $pdo->lastInsertId())->fetch();
    respond(201, ['user' => publicStaff($row)]);
}

if ($action === 'staff_needs_setup') {
    $count = (int) $pdo->query("SELECT COUNT(*) FROM $T_STAFF")->fetchColumn();
    respond(200, ['needsSetup' => $count === 0]);
}

if ($action === 'staff_login') {
    $email = strtolower(str($input, 'email'));
    $password = (string) ($input['password'] ?? '');
    $stmt = $pdo->prepare("SELECT * FROM $T_STAFF WHERE email = ?");
    $stmt->execute([$email]);
    $row = $stmt->fetch();
    $fail = ['error' => 'That email and password do not match an active account'];
    if (!$row) {
        password_hash($password, PASSWORD_DEFAULT); // takes as long as a real check
        respond(401, $fail);
    }
    if ($row['locked_until'] !== null && strtotime((string) $row['locked_until']) > time()) {
        respond(423, ['error' => 'Too many attempts. This account is locked for 15 minutes.']);
    }
    if (!password_verify($password, (string) $row['password_hash'])) {
        $failed = (int) $row['failed_logins'] + 1;
        $lock = $failed >= 5 ? date('Y-m-d H:i:s', time() + 900) : null;
        $pdo->prepare("UPDATE $T_STAFF SET failed_logins = ?, locked_until = ? WHERE id = ?")
            ->execute([$lock ? 0 : $failed, $lock, $row['id']]);
        respond(401, $fail);
    }
    if (!$row['active']) respond(401, $fail);
    if (password_needs_rehash((string) $row['password_hash'], PASSWORD_DEFAULT)) {
        $pdo->prepare("UPDATE $T_STAFF SET password_hash = ? WHERE id = ?")
            ->execute([password_hash($password, PASSWORD_DEFAULT), $row['id']]);
    }
    $pdo->prepare("UPDATE $T_STAFF SET failed_logins = 0, locked_until = NULL, last_login = NOW() WHERE id = ?")
        ->execute([$row['id']]);
    respond(200, ['user' => publicStaff($row)]);
}

if ($action === 'staff_get') {
    $stmt = $pdo->prepare("SELECT * FROM $T_STAFF WHERE id = ?");
    $stmt->execute([(int) ($input['id'] ?? 0)]);
    $row = $stmt->fetch();
    respond(200, ['user' => $row ? publicStaff($row) : null]);
}

if ($action === 'staff_list') {
    $rows = $pdo->query("SELECT * FROM $T_STAFF ORDER BY active DESC, name")->fetchAll();
    respond(200, ['users' => array_map('publicStaff', $rows)]);
}

if ($action === 'staff_save') {
    // Create or update an account (the website only lets administrators call this).
    $id = (int) ($input['id'] ?? 0);
    $email = strtolower(str($input, 'email'));
    $name = str($input, 'name', 120);
    $roles = cleanRoles($input['roles'] ?? []);
    $active = !empty($input['active']) ? 1 : 0;
    $password = (string) ($input['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $name === '') {
        respond(400, ['error' => 'Enter a name and a valid email address']);
    }
    if ($password !== '' && !goodPassword($password)) {
        respond(400, ['error' => 'Passwords need at least 10 characters']);
    }
    $dupe = $pdo->prepare("SELECT id FROM $T_STAFF WHERE email = ? AND id <> ?");
    $dupe->execute([$email, $id]);
    if ($dupe->fetch()) respond(409, ['error' => 'Another account already uses that email']);

    if ($id === 0) {
        if ($password === '') respond(400, ['error' => 'Set a temporary password for the new account']);
        $pdo->prepare("INSERT INTO $T_STAFF (email, name, roles, password_hash, active, must_change) VALUES (?, ?, ?, ?, ?, 1)")
            ->execute([$email, $name, $roles, password_hash($password, PASSWORD_DEFAULT), $active]);
        $id = (int) $pdo->lastInsertId();
    } else {
        $cur = $pdo->prepare("SELECT * FROM $T_STAFF WHERE id = ?");
        $cur->execute([$id]);
        $before = $cur->fetch();
        if (!$before) respond(404, ['error' => 'No such account']);
        // Never leave the site without an active administrator.
        $wasAdmin = $before['active'] && in_array('admin', explode(',', $before['roles']), true);
        $staysAdmin = $active && in_array('admin', explode(',', $roles), true);
        if ($wasAdmin && !$staysAdmin) {
            $others = (int) $pdo->query("SELECT COUNT(*) FROM $T_STAFF WHERE active = 1 AND FIND_IN_SET('admin', roles) AND id <> $id")->fetchColumn();
            if ($others === 0) respond(409, ['error' => 'Keep at least one active administrator']);
        }
        $pdo->prepare("UPDATE $T_STAFF SET email = ?, name = ?, roles = ?, active = ? WHERE id = ?")
            ->execute([$email, $name, $roles, $active, $id]);
        if ($password !== '') {
            // An administrator set a new temporary password: sign the person out everywhere.
            $pdo->prepare("UPDATE $T_STAFF SET password_hash = ?, must_change = 1, failed_logins = 0, locked_until = NULL,
                session_version = session_version + 1 WHERE id = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
        }
        if ($before['roles'] !== $roles || (int) $before['active'] !== $active) {
            $pdo->prepare("UPDATE $T_STAFF SET session_version = session_version + 1 WHERE id = ?")->execute([$id]);
        }
    }
    $row = $pdo->query("SELECT * FROM $T_STAFF WHERE id = $id")->fetch();
    respond(200, ['user' => publicStaff($row)]);
}

if ($action === 'staff_password') {
    // A signed-in person changes their own password.
    $stmt = $pdo->prepare("SELECT * FROM $T_STAFF WHERE id = ?");
    $stmt->execute([(int) ($input['id'] ?? 0)]);
    $row = $stmt->fetch();
    if (!$row || !$row['active']) respond(404, ['error' => 'No such account']);
    if (!password_verify((string) ($input['current'] ?? ''), (string) $row['password_hash'])) {
        respond(401, ['error' => 'Your current password is not right']);
    }
    $new = (string) ($input['password'] ?? '');
    if (!goodPassword($new)) respond(400, ['error' => 'Passwords need at least 10 characters']);
    $pdo->prepare("UPDATE $T_STAFF SET password_hash = ?, must_change = 0, session_version = session_version + 1 WHERE id = ?")
        ->execute([password_hash($new, PASSWORD_DEFAULT), $row['id']]);
    $stmt->execute([$row['id']]);
    respond(200, ['user' => publicStaff($stmt->fetch())]);
}

/* ------------------------------------------------------------------------- */
/* Inbox: membership applications and messages                                */
/* ------------------------------------------------------------------------- */

const APP_STATUSES = ['new', 'in_progress', 'approved', 'declined', 'closed'];
const MSG_STATUSES = ['new', 'in_progress', 'answered', 'closed'];

function inboxTable(string $type): string
{
    global $T_APPS, $T_MSGS;
    if ($type === 'application') return $T_APPS;
    if ($type === 'message') return $T_MSGS;
    respond(400, ['error' => 'Unknown inbox type']);
}

$appCols = "id, name, phone, email, member_type, club, position, country, source, surname, first_name,
    date_of_birth, address, id_number, conditions_agreed, signature, signed_on, status, created_at";

if ($action === 'inbox_counts') {
    $apps = $pdo->query("SELECT status, COUNT(*) n FROM $T_APPS GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
    $msgs = $pdo->query("SELECT status, COUNT(*) n FROM $T_MSGS GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
    respond(200, ['applications' => $apps, 'messages' => $msgs]);
}

if ($action === 'inbox_list') {
    $type = str($input, 'type', 20);
    $table = inboxTable($type);
    $status = str($input, 'status', 20);
    $q = str($input, 'q', 100);
    $where = [];
    $params = [];
    if ($status !== '' && $status !== 'all') {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    if ($q !== '') {
        $where[] = '(name LIKE ? OR phone LIKE ? OR email LIKE ?)';
        array_push($params, "%$q%", "%$q%", "%$q%");
    }
    $cols = $type === 'application' ? $appCols : '*';
    $sql = "SELECT $cols, (SELECT COUNT(*) FROM $T_REPLIES r WHERE r.item_type = '$type' AND r.item_id = t.id) AS replies
        FROM $table t" . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at DESC, id DESC LIMIT 500';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    respond(200, ['items' => $stmt->fetchAll()]);
}

if ($action === 'inbox_get') {
    $type = str($input, 'type', 20);
    $table = inboxTable($type);
    $id = (int) ($input['id'] ?? 0);
    $cols = $type === 'application' ? $appCols : '*';
    $stmt = $pdo->prepare("SELECT $cols FROM $table WHERE id = ?");
    $stmt->execute([$id]);
    $item = $stmt->fetch();
    if (!$item) respond(404, ['error' => 'Not found']);
    $r = $pdo->prepare("SELECT * FROM $T_REPLIES WHERE item_type = ? AND item_id = ? ORDER BY created_at, id");
    $r->execute([$type, $id]);
    $member = !empty($item['phone']) ? lookupMember($pdo, $config, (string) $item['phone']) : null;
    respond(200, ['item' => $item, 'replies' => $r->fetchAll(), 'memberFound' => $member !== null,
        'mailEnabled' => !empty($config['mail']['from'])]);
}

if ($action === 'inbox_status') {
    $type = str($input, 'type', 20);
    $table = inboxTable($type);
    $status = str($input, 'status', 20);
    $allowed = $type === 'application' ? APP_STATUSES : MSG_STATUSES;
    if (!in_array($status, $allowed, true)) respond(400, ['error' => 'Unknown status']);
    $ids = array_values(array_filter(array_map('intval', (array) ($input['ids'] ?? [$input['id'] ?? 0]))));
    if (!$ids) respond(400, ['error' => 'Nothing selected']);
    $marks = implode(',', array_fill(0, count($ids), '?'));
    $pdo->prepare("UPDATE $table SET status = ? WHERE id IN ($marks)")->execute([$status, ...$ids]);
    respond(200, ['ok' => true]);
}

if ($action === 'inbox_reply') {
    $type = str($input, 'type', 20);
    $table = inboxTable($type);
    $id = (int) ($input['id'] ?? 0);
    $channel = str($input, 'channel', 20);
    if (!in_array($channel, ['email', 'whatsapp', 'sms', 'phone', 'note'], true)) respond(400, ['error' => 'Unknown channel']);
    $subject = str($input, 'subject');
    $body = str($input, 'body', 8000);
    if ($body === '') respond(400, ['error' => 'Write a message first']);
    $stmt = $pdo->prepare("SELECT * FROM $table WHERE id = ?");
    $stmt->execute([$id]);
    $item = $stmt->fetch();
    if (!$item) respond(404, ['error' => 'Not found']);

    $delivered = 0;
    if ($channel === 'email') {
        if (empty($item['email'])) respond(400, ['error' => 'This person did not give an email address']);
        if (empty($config['mail']['from'])) respond(503, ['error' => 'Email sending is not set up yet (mail settings in config.php)']);
        $delivered = sendMail($config, (string) $item['email'], $subject ?: 'Your message to PFAG', $body) ? 1 : 0;
        if (!$delivered) respond(502, ['error' => 'The email could not be sent. Please try again or call the person.']);
    }
    $pdo->prepare("INSERT INTO $T_REPLIES (item_type, item_id, staff_id, staff_name, channel, subject, body, delivered)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        ->execute([$type, $id, (int) ($input['staffId'] ?? 0) ?: null, str($input, 'staffName', 120) ?: null,
            $channel, $subject ?: null, $body, $delivered]);
    // Answering moves a new item along, so the list shows what still needs a reply.
    if ($channel !== 'note' && $item['status'] === 'new') {
        $pdo->prepare("UPDATE $table SET status = ? WHERE id = ?")
            ->execute([$type === 'message' ? 'answered' : 'in_progress', $id]);
    }
    respond(201, ['ok' => true, 'delivered' => (bool) $delivered]);
}

if ($action === 'apps_export') {
    // Applications for a spreadsheet download; optionally only new ones or since a date.
    $status = str($input, 'status', 20);
    $since = str($input, 'since', 10);
    $where = [];
    $params = [];
    if ($status !== '' && $status !== 'all') {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $since)) {
        $where[] = 'created_at >= ?';
        $params[] = $since . ' 00:00:00';
    }
    $ids = array_values(array_filter(array_map('intval', (array) ($input['ids'] ?? []))));
    if ($ids) {
        $where[] = 'id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')';
        array_push($params, ...$ids);
    }
    $stmt = $pdo->prepare("SELECT $appCols FROM $T_APPS" . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY created_at, id');
    $stmt->execute($params);
    respond(200, ['items' => $stmt->fetchAll()]);
}

respond(404, ['error' => 'Unknown action']);
