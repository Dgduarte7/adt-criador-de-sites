<?php
// Página pública de um site criado no editor: site.php?s=<slug>
// Sites não publicados só aparecem para o próprio dono (como prévia).
declare(strict_types=1);
require __DIR__ . '/db.php';

$slug = (string)($_GET['s'] ?? '');
$row = null;

if (preg_match('/^[a-z0-9-]{1,80}$/', $slug)) {
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    try {
        $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        $conn->set_charset('utf8mb4');
        $st = $conn->prepare('SELECT username, template, title, data, published FROM sites WHERE slug = ?');
        $st->bind_param('s', $slug);
        $st->execute();
        $row = $st->get_result()->fetch_assoc();
        $st->close();
        $conn->close();
    } catch (mysqli_sql_exception $e) {
        error_log('ADT site: ' . $e->getMessage());
    }
}

$isOwner = $row && ($_SESSION['username'] ?? null) === $row['username'];
if (!$row || (!$row['published'] && !$isOwner)) {
    http_response_code(404);
    echo '<!DOCTYPE html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<title>Site não encontrado</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#07080f;color:#eef1fb;font-family:system-ui;text-align:center">'
        . '<div><h1 style="font-size:64px;margin:0">404</h1><p>Este site não existe ou ainda não foi publicado.</p><p><a style="color:#8ef0ff" href="index.html">Criar meu site com a ADT</a></p></div></body></html>';
    exit;
}

$payload = json_encode(
    ['template' => $row['template'], 'data' => json_decode($row['data'], true) ?: []],
    JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE
);
$draftBanner = !$row['published'];
?><!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title><?= htmlspecialchars($row['title'], ENT_QUOTES, 'UTF-8') ?></title>
</head>
<body style="background:#07080f">
<script type="application/json" id="site-data"><?= $payload ?></script>
<script type="module">
    import { renderSite } from './js/templates.js';
    const { template, data } = JSON.parse(document.getElementById('site-data').textContent);
    let html = renderSite(template, data);
    <?php if ($draftBanner): ?>
    html = html.replace('<body', '<body style="padding-top:38px"').replace(/(<body[^>]*>)/,
        '$1<div style="position:fixed;top:0;left:0;right:0;z-index:999;padding:9px;text-align:center;font:500 14px system-ui;background:#ffd166;color:#222">Rascunho — só você está vendo. Publique no editor para liberar o link.</div>');
    <?php endif; ?>
    document.open();
    document.write(html);
    document.close();
</script>
</body>
</html>
