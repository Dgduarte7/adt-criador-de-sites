<?php
// Login: confere usuário e senha no banco e abre a sessão.
// Recebe o POST de login.html e, se der certo, leva para a escolha de modelos.
declare(strict_types=1);
require __DIR__ . '/db.php';

require_post('login.html');   // só aceita envio de formulário (POST)

$user = trim((string)($_POST['username'] ?? ''));
$pass = (string)($_POST['password'] ?? '');

if ($user === '' || $pass === '') {
    redirect('login.html?erro=credenciais');
}

$conn = db('login.html');

// Busca o usuário com prepared statement (protege contra SQL injection)
try {
    $stmt = $conn->prepare('SELECT username, password FROM usuarios WHERE username = ? LIMIT 1');
    $stmt->bind_param('s', $user);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
} catch (mysqli_sql_exception $e) {
    error_log('ADT login: ' . $e->getMessage());
    redirect('login.html?erro=servidor');
}

// Mesma mensagem para usuário inexistente e senha errada (não revela quais usuários existem)
if (!$row || !password_verify($pass, $row['password'])) {
    redirect('login.html?erro=credenciais');
}

// Atualiza o hash se o algoritmo padrão do PHP mudou
if (password_needs_rehash($row['password'], PASSWORD_DEFAULT)) {
    $newHash = password_hash($pass, PASSWORD_DEFAULT);
    $up = $conn->prepare('UPDATE usuarios SET password = ? WHERE username = ?');
    $up->bind_param('ss', $newHash, $row['username']);
    $up->execute();
    $up->close();
}

// Novo id de sessão ao logar: evita sequestro de sessão (session fixation)
session_regenerate_id(true);
$_SESSION['username'] = $row['username'];

$conn->close();
redirect('layouts.html');
