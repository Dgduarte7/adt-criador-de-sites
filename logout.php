<?php
// Logout: apaga os dados da sessão, o cookie de sessão e volta para o login.
declare(strict_types=1);
require __DIR__ . '/db.php';

$_SESSION = [];
// Expira o cookie da sessão no navegador
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'], $p['secure'], $p['httponly']);
}
session_destroy();

redirect('login.html?sucesso=saiu');
