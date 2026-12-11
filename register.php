<?php
declare(strict_types=1);
require __DIR__ . '/db.php';

require_post('register.html');

$user = trim((string)($_POST['username'] ?? ''));
$pass = (string)($_POST['password'] ?? '');

if (!preg_match('/^[A-Za-z0-9_.\-]{3,32}$/', $user)) {
    redirect('register.html?erro=usuario');
}
if (strlen($pass) < 6) {
    redirect('register.html?erro=senha');
}

$conn = db('register.html');
$hash = password_hash($pass, PASSWORD_DEFAULT);

try {
    $stmt = $conn->prepare('INSERT INTO usuarios (username, password) VALUES (?, ?)');
    $stmt->bind_param('ss', $user, $hash);
    $stmt->execute();
    $stmt->close();
} catch (mysqli_sql_exception $e) {
    if ($e->getCode() === 1062) { // chave duplicada → usuário já existe
        redirect('register.html?erro=existe');
    }
    error_log('ADT register: ' . $e->getMessage());
    redirect('register.html?erro=servidor');
}

$conn->close();
redirect('login.html?sucesso=registrado');
