<?php
// API JSON dos sites do usuário logado.
//   GET                         → lista os sites
//   GET  ?id=N                  → um site com os dados
//   POST {action:"save", id?, template, title, data}
//   POST {action:"publish", id, published}
//   POST {action:"delete", id}
declare(strict_types=1);
require __DIR__ . '/../db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const TEMPLATES = ['neon', 'aurora', 'brasa', 'orbit', 'papel', 'pulse'];
const MAX_DATA = 500000; // ~500 KB de conteúdo por site

function out(array $body, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

$user = $_SESSION['username'] ?? null;
if (!$user) {
    out(['error' => 'login'], 401);
}

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
try {
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    $conn->set_charset('utf8mb4');
} catch (mysqli_sql_exception $e) {
    error_log('ADT api: ' . $e->getMessage());
    out(['error' => 'servidor'], 500);
}

/** Busca um site do usuário (ou encerra com 404). */
function own_site(mysqli $conn, string $user, int $id, bool $withData = false): array
{
    $cols = 'id, slug, template, title, published, updated_at' . ($withData ? ', data' : '');
    $st = $conn->prepare("SELECT $cols FROM sites WHERE id = ? AND username = ?");
    $st->bind_param('is', $id, $user);
    $st->execute();
    $row = $st->get_result()->fetch_assoc();
    $st->close();
    if (!$row) {
        out(['error' => 'nao_encontrado'], 404);
    }
    $row['id'] = (int)$row['id'];
    $row['published'] = (bool)$row['published'];
    if ($withData) {
        $row['data'] = json_decode($row['data'], true) ?: new stdClass();
    }
    return $row;
}

function make_slug(string $title): string
{
    $s = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $title) ?: '';
    $s = strtolower(trim(preg_replace('/[^A-Za-z0-9]+/', '-', $s), '-'));
    $s = substr($s ?: 'site', 0, 50);
    return $s . '-' . bin2hex(random_bytes(3));
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        if (isset($_GET['id'])) {
            out(own_site($conn, $user, (int)$_GET['id'], true));
        }
        $st = $conn->prepare('SELECT id, slug, template, title, published, updated_at FROM sites WHERE username = ? ORDER BY updated_at DESC');
        $st->bind_param('s', $user);
        $st->execute();
        $rows = $st->get_result()->fetch_all(MYSQLI_ASSOC);
        foreach ($rows as &$r) {
            $r['id'] = (int)$r['id'];
            $r['published'] = (bool)$r['published'];
        }
        out(['sites' => $rows]);
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        out(['error' => 'metodo'], 405);
    }
    // Exigir JSON impede envio por formulários de outros sites (CSRF)
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        out(['error' => 'tipo'], 415);
    }
    $in = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($in)) {
        out(['error' => 'json'], 400);
    }

    switch ($in['action'] ?? '') {
        case 'save':
            $template = (string)($in['template'] ?? '');
            $title = trim(mb_substr((string)($in['title'] ?? ''), 0, 120)) ?: 'Meu site';
            if (!in_array($template, TEMPLATES, true) || !is_array($in['data'] ?? null)) {
                out(['error' => 'dados'], 422);
            }
            $data = json_encode($in['data'], JSON_UNESCAPED_UNICODE);
            if (strlen($data) > MAX_DATA) {
                out(['error' => 'grande'], 413);
            }
            $id = (int)($in['id'] ?? 0);
            if ($id) {
                own_site($conn, $user, $id); // confere o dono
                $st = $conn->prepare('UPDATE sites SET template = ?, title = ?, data = ? WHERE id = ? AND username = ?');
                $st->bind_param('sssis', $template, $title, $data, $id, $user);
                $st->execute();
                $st->close();
            } else {
                $slug = make_slug($title);
                $st = $conn->prepare('INSERT INTO sites (username, slug, template, title, data) VALUES (?, ?, ?, ?, ?)');
                $st->bind_param('sssss', $user, $slug, $template, $title, $data);
                $st->execute();
                $id = (int)$conn->insert_id;
                $st->close();
            }
            out(own_site($conn, $user, $id));

        case 'publish':
            $id = (int)($in['id'] ?? 0);
            own_site($conn, $user, $id);
            $pub = !empty($in['published']) ? 1 : 0;
            $st = $conn->prepare('UPDATE sites SET published = ? WHERE id = ? AND username = ?');
            $st->bind_param('iis', $pub, $id, $user);
            $st->execute();
            $st->close();
            out(own_site($conn, $user, $id));

        case 'delete':
            $id = (int)($in['id'] ?? 0);
            own_site($conn, $user, $id);
            $st = $conn->prepare('DELETE FROM sites WHERE id = ? AND username = ?');
            $st->bind_param('is', $id, $user);
            $st->execute();
            $st->close();
            out(['ok' => true]);

        default:
            out(['error' => 'acao'], 400);
    }
} catch (mysqli_sql_exception $e) {
    error_log('ADT api: ' . $e->getMessage());
    out(['error' => 'servidor'], 500);
}
