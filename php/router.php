<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
// ════════════════════════════════════════════════════
//  router.php  —  anykoyari by j
//  Called directly: /anykoyari/router.php?_path=products
//  No mod_rewrite needed!
// ════════════════════════════════════════════════════

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

// ── Helpers ──────────────────────────────────────────
function method(): string { return $_SERVER['REQUEST_METHOD']; }
function body(): array    { return json_decode(file_get_contents('php://input'), true) ?? []; }
function json($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function notFound(): void { json(['error' => 'Not found'], 404); }

// ── Parse ?_path=products/123 ────────────────────────
$raw  = trim($_GET['_path'] ?? '', '/');
$segs = array_values(array_filter(explode('/', $raw)));

require_once __DIR__ . '/db.php';

$resource = $segs[0] ?? '';

switch ($resource) {
    case 'auth':      require __DIR__ . '/../api/auth.php';      break;
    case 'products':  require __DIR__ . '/../api/products.php';  break;
    case 'cart':      require __DIR__ . '/../api/cart.php';      break;
    case 'orders':    require __DIR__ . '/../api/orders.php';    break;
    case 'seed':      require __DIR__ . '/../api/seed.php';      break;
    default:          notFound();
}
