<?php
// Conexão compartilhada com o banco de dados (MySQL/MariaDB do XAMPP).
// Crie o banco com o arquivo schema.sql antes do primeiro uso.

declare(strict_types=1);

const DB_HOST = 'localhost';
const DB_USER = 'root';
const DB_PASS = '';
const DB_NAME = 'painel_login';

if (session_status() === PHP_SESSION_NONE) {
    session_start([
        'cookie_httponly' => true,
        'cookie_samesite' => 'Lax',
    ]);
}

/** Redireciona e encerra a requisição. */
function redirect(string $to): never
{
    header('Location: ' . $to, true, 303);
    exit;
}

/** Retorna a conexão ou redireciona com erro genérico (sem expor detalhes do servidor). */
function db(string $onErrorRedirect): mysqli
{
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    try {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        $conn->set_charset('utf8mb4');
        return $conn;
    } catch (mysqli_sql_exception $e) {
        error_log('ADT DB: ' . $e->getMessage());
        redirect($onErrorRedirect . '?erro=servidor');
    }
}

function require_post(string $fallback): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        redirect($fallback);
    }
}
