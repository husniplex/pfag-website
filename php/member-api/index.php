<?php
/**
 * PFAG member API
 *
 * Runs on PFAG's Namecheap hosting next to the PFAG App database and lets the
 * new website (on Vercel) do two things, and nothing else:
 *   POST ?action=verify  { "phone": "..." }  -> is this phone a PFAG member?
 *   POST ?action=apply   { name, phone, ... } -> save a membership application
 *
 * Every request must carry the shared secret in the X-PFAG-Key header.
 * Member details are never returned beyond a first name and member type.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $status, array $body): void
{
    http_response_code($status);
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

$action = $_GET['action'] ?? '';

if ($action === 'verify') {
    $phone = phoneKey((string) ($input['phone'] ?? ''));
    if (strlen($phone) < 9) {
        respond(200, ['member' => false]);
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
            respond(200, [
                'member' => true,
                'firstName' => isset($row['first_name']) ? (string) $row['first_name'] : null,
                'memberType' => isset($row['member_type']) ? (string) $row['member_type'] : null,
            ]);
        }
    }
    respond(200, ['member' => false]);
}

if ($action === 'apply') {
    $fields = ['name', 'phone', 'email', 'memberType', 'club', 'position', 'country', 'source',
        // Full membership form (PFAG-Membership-Form.pdf)
        'surname', 'firstName', 'dob', 'address', 'idNumber', 'signature', 'signedOn'];
    $data = [];
    foreach ($fields as $f) {
        $data[$f] = mb_substr(trim((string) ($input[$f] ?? '')), 0, 200);
    }
    if ($data['name'] === '' || strlen(phoneKey($data['phone'])) < 9) {
        respond(400, ['error' => 'Name and phone are required']);
    }
    $table = ident($config['applications_table']);
    $pdo->exec("CREATE TABLE IF NOT EXISTS $table (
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
    $date = static fn(string $d): ?string => preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) ? $d : null;
    $stmt = $pdo->prepare("INSERT INTO $table (name, phone, email, member_type, club, position, country, source,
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

respond(404, ['error' => 'Unknown action']);
