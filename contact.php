<?php
declare(strict_types=1);

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

header('Content-Type: application/json');

// ── Honeypot — silently succeed so bots think they won ──
$gotcha = $_POST['_gotcha'] ?? '';
if ($gotcha !== '') {
    echo json_encode(['ok' => true]);
    exit;
}

// ── Sanitize ──
function clean(string $val): string {
    return htmlspecialchars(strip_tags(trim($val)), ENT_QUOTES, 'UTF-8');
}

$name    = clean($_POST['name']    ?? '');
$email   = clean($_POST['email']   ?? '');
$phone   = clean($_POST['phone']   ?? '');
$matter  = clean($_POST['matter']  ?? '');
$message = clean($_POST['message'] ?? '');

// ── Server-side validation ──
$errors = [];

if (mb_strlen($name) < 2) {
    $errors[] = 'Please enter your full name.';
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors[] = 'Please enter a valid email address.';
}

if (empty($matter)) {
    $errors[] = 'Please select an area of interest.';
}

if (mb_strlen($message) < 10) {
    $errors[] = 'Please provide a brief description of your matter.';
}

if (!empty($errors)) {
    http_response_code(422);
    echo json_encode(['error' => implode(' ', $errors)]);
    exit;
}

// ── Build email ──
$to      = 'justin@huffmanlawpc.com';
$subject = 'New Contact — Huffman Law Firm Website';

$body  = "New contact form submission from huffmanlawpc.com\n";
$body .= str_repeat('─', 48) . "\n\n";
$body .= "Name:    {$name}\n";
$body .= "Email:   {$email}\n";
if ($phone !== '') {
    $body .= "Phone:   {$phone}\n";
}
$body .= "Matter:  {$matter}\n\n";
$body .= "Message:\n{$message}\n\n";
$body .= str_repeat('─', 48) . "\n";
$body .= "Sent via huffmanlawpc.com\n";

$headers  = "From: noreply@huffmanlawpc.com\r\n";
$headers .= "Reply-To: {$name} <{$email}>\r\n";
$headers .= "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

// ── Send ──
$sent = mail($to, $subject, $body, $headers);

if ($sent) {
    echo json_encode(['ok' => true]);
} else {
    http_response_code(500);
    echo json_encode(['error' => 'The message could not be sent. Please email justin@huffmanlawpc.com directly.']);
}
