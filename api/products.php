<?php
// ════════════════════════════════════════════════════
//  api/products.php
//  GET    /api/products         →  all products
//  GET    /api/products/:id     →  single product
//  POST   /api/products         →  create  (admin)
//  PUT    /api/products/:id     →  update  (admin)
//  DELETE /api/products/:id     →  delete  (admin)
// ════════════════════════════════════════════════════

$pdo = getPDO();
$id  = isset($segs[1]) ? (int) $segs[1] : null;

// Helper: turn a DB row into the shape the front-end expects
function formatProduct(array $row): array {
    return [
        'id'           => (string) $row['id'],
        'name'         => $row['name'],
        'desc'         => $row['desc'],
        'price'        => (float)  $row['price'],
        'category'     => $row['category'],
        'image'        => ((strpos($row['image'], 'http') === 0) || ($row['image'][0] === '/') || (strpos($row['image'], 'images/') === 0))
                             ? $row['image']
                             : 'images/' . $row['image'],
        'inStock'      => (bool)   $row['in_stock'],
        'customizable' => (bool)   $row['customizable'],
        'tags'         => json_decode($row['tags'] ?? '[]', true),
        'createdAt'    => $row['created_at'],
    ];
}

// ── GET /api/products ────────────────────────────────
if (!$id && method() === 'GET') {
    $rows = $pdo->query('SELECT * FROM products ORDER BY created_at DESC')->fetchAll();
    json(array_map('formatProduct', $rows));
}

// ── GET /api/products/:id ────────────────────────────
if ($id && method() === 'GET') {
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    if (!$row) json(['error' => 'Product not found'], 404);
    json(formatProduct($row));
}

// ── POST /api/products ───────────────────────────────
if (!$id && method() === 'POST') {
    $d = body();
    if (empty($d['name']) || empty($d['desc']) || empty($d['price']) || empty($d['image'])) {
        json(['error' => 'name, desc, price, and image are required'], 400);
    }
    $stmt = $pdo->prepare(
        'INSERT INTO products (name, `desc`, price, category, image, in_stock, customizable, tags)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $d['name'],
        $d['desc'],
        (float) $d['price'],
        in_array($d['category'] ?? '', ['clay','crochet']) ? $d['category'] : 'clay',
        $d['image'],
        isset($d['inStock'])      ? (int)(bool)$d['inStock']      : 1,
        isset($d['customizable']) ? (int)(bool)$d['customizable'] : 0,
        json_encode(array_values(array_filter((array)($d['tags'] ?? [])))),
    ]);
    $newId = (int) $pdo->lastInsertId();
    $stmt2 = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt2->execute([$newId]);
    json(formatProduct($stmt2->fetch()), 201);
}

// ── PUT /api/products/:id ────────────────────────────
if ($id && method() === 'PUT') {
    $d    = body();
    $stmt = $pdo->prepare('SELECT id FROM products WHERE id = ?');
    $stmt->execute([$id]);
    if (!$stmt->fetch()) json(['error' => 'Product not found'], 404);

    $fields = [];
    $params = [];
    $map = [
        'name'         => 'name',
        'desc'         => '`desc`',
        'price'        => 'price',
        'category'     => 'category',
        'image'        => 'image',
        'inStock'      => 'in_stock',
        'customizable' => 'customizable',
        'tags'         => 'tags',
    ];
    foreach ($map as $jsKey => $col) {
        if (!array_key_exists($jsKey, $d)) continue;
        $fields[] = "$col = ?";
        $val = $d[$jsKey];
        if ($jsKey === 'tags')         $val = json_encode(array_values(array_filter((array)$val)));
        if ($jsKey === 'inStock')      $val = (int)(bool)$val;
        if ($jsKey === 'customizable') $val = (int)(bool)$val;
        $params[] = $val;
    }
    if (empty($fields)) json(['error' => 'Nothing to update'], 400);
    $params[] = $id;
    $pdo->prepare('UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = ?')
        ->execute($params);

    $stmt2 = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt2->execute([$id]);
    json(formatProduct($stmt2->fetch()));
}

// ── DELETE /api/products/:id ─────────────────────────
if ($id && method() === 'DELETE') {
    $stmt = $pdo->prepare('SELECT id FROM products WHERE id = ?');
    $stmt->execute([$id]);
    if (!$stmt->fetch()) json(['error' => 'Product not found'], 404);

    // cart_items rows referencing this product are removed automatically
    // via the ON DELETE CASCADE foreign key defined in schema.sql
    $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
    json(['success' => true]);
}

notFound();
