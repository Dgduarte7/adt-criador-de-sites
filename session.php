<?php
// Retorna o usuário logado em JSON (usado pela página de modelos para mostrar "Olá, fulano").
declare(strict_types=1);
require __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

echo json_encode([
    'user' => isset($_SESSION['username']) ? $_SESSION['username'] : null,
]);
