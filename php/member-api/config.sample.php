<?php
// Copy this file to config.php on the Namecheap server and fill it in.
// config.php is never committed to GitHub.
return [
    // Long random secret shared with the website (MEMBER_API_KEY on Vercel).
    // Generate one with: openssl rand -hex 32
    'api_key' => 'CHANGE_ME',

    // The PFAG App database (cPanel > MySQL Databases shows the name and user).
    'db' => [
        'dsn'  => 'mysql:host=localhost;dbname=CHANGE_ME;charset=utf8mb4',
        'user' => 'CHANGE_ME',
        'pass' => 'CHANGE_ME',
    ],

    // Where the PFAG App keeps its members. Use the real table and column names
    // from phpMyAdmin. Set a column to null if the app doesn't have it.
    'members' => [
        'table'       => 'members',
        'phone'       => 'phone',
        'email'       => 'email',
        'first_name'  => 'first_name',
        'member_type' => null,
        // Optional: only count rows where this column equals 'active_value'.
        'active'       => null,
        'active_value' => 1,
    ],

    // New website applications go into their own table, so the app's data is
    // never changed. The membership team reviews them from here.
    'applications_table' => 'pfag_web_applications',

    // Replies to applicants and members are emailed from this PFAG mailbox
    // (create it in cPanel > Email Accounts if it doesn't exist). Leave 'from'
    // empty to switch email replies off; staff can still reply by WhatsApp or phone.
    'mail' => [
        'from'      => 'membership@pfag.com.gh',
        'from_name' => 'PFAG Membership',
        'reply_to'  => 'membership@pfag.com.gh',
    ],

    // Largest file (MB) staff can upload through the website, such as a PDF report.
    'upload_max_mb' => 100,
];
