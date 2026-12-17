<?php
// api/cart.php
// GET    /api/cart/:email                  ->  get cart (populated)
// POST   /api/cart/:email/add              ->  add item
// PUT    /api/cart/:email/item/:productId  ->  update qty
// DELETE /api/cart/:email/item/:productId  ->  remove item
// DELETE /api/cart/:email                  ->  clear cart

$pdo        = getPDO();
$email      = strtolower(trim($segs[1] ?? ''));
$subAction  = $segs[2] ?? '';
$productId  = isset($segs[3]) ? (int) $segs[3] : null;

// GET /api/cart/custom-orders (admin use)
if ($email === 'custom-orders' && method() === 'GET') {
    $stmt = $pdo->query(
        'SELECT ci.product_id, ci.qty, ci.custom_color, ci.custom_notes,
                c.user_email,
                p.name, p.price, p.image, p.category
         FROM   cart_items ci
         JOIN   carts    c ON c.id = ci.cart_id
         JOIN   products p ON p.id = ci.product_id
         WHERE  ci.custom_color IS NOT NULL
            OR  (ci.custom_notes IS NOT NULL AND ci.custom_notes != "")
         ORDER  BY ci.cart_id DESC'
    );
    json($stmt->fetchAll());
}

if (!$email) json(['error' => 'Email required'], 400);

// Ensure a cart row exists for this email
function ensureCart(PDO $pdo, string $email): int {
    $stmt = $pdo->prepare('SELECT id FROM carts WHERE user_email = ?');
    $stmt->execute([$email]);
    $row = $stmt->fetch();
    if ($row) return (int) $row['id'];
    $pdo->prepare('INSERT INTO carts (user_email) VALUES (?)')->execute([$email]);
    return (int) $pdo->lastInsertId();
}

// Format a cart item row for the front-end
function formatCartItem(array $row): array {
    return [
        'productId'   => (string) $row['product_id'],
        'qty'         => (int)    $row['qty'],
        'name'        => $row['name'],
        'price'       => (float)  $row['price'],
        'image'       => ((strpos($row['image'], 'http') === 0) || ($row['image'][0] === '/') || (strpos($row['image'], 'images/') === 0))
                         ? $row['image']
                         : 'images/' . $row['image'],
        'category'    => $row['category'],
        'desc'        => $row['desc'],
        'inStock'     => (bool)   $row['in_stock'],
        'customColor' => $row['custom_color'] ?? null,
        'customNotes' => $row['custom_notes'] ?? null,
    ];
}

// GET /api/cart/:email
if (!$subAction && method() === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT ci.product_id, ci.qty, ci.custom_color, ci.custom_notes,
                p.name, p.price, p.image, p.category, p.`desc`, p.in_stock
         FROM   carts c
         JOIN   cart_items ci ON ci.cart_id = c.id
         JOIN   products   p  ON p.id = ci.product_id
         WHERE  c.user_email = ?'
    );
    $stmt->execute([$email]);
    json(array_map('formatCartItem', $stmt->fetchAll()));
}

// POST /api/cart/:email/add
if ($subAction === 'add' && method() === 'POST') {
    $d           = body();
    $productId   = (int) ($d['productId'] ?? 0);
    $qty         = max(1, (int) ($d['qty'] ?? 1));
    $customColor = isset($d['customColor']) ? trim($d['customColor']) : null;
    $customNotes = isset($d['customNotes']) ? trim($d['customNotes']) : null;

    if (!$productId) json(['error' => 'productId required'], 400);

    $stmt = $pdo->prepare('SELECT id, in_stock FROM products WHERE id = ?');
    $stmt->execute([$productId]);
    $product = $stmt->fetch();
    if (!$product)             json(['error' => 'Product not found'], 404);
    if (!$product['in_stock']) json(['error' => 'Product out of stock'], 400);

    $cartId = ensureCart($pdo, $email);

    $pdo->prepare(
        'INSERT INTO cart_items (cart_id, product_id, qty, custom_color, custom_notes)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty),
           custom_color = VALUES(custom_color),
           custom_notes = VALUES(custom_notes)'
    )->execute([$cartId, $productId, $qty, $customColor, $customNotes]);

    json(['success' => true]);
}

// PUT /api/cart/:email/item/:productId
if ($subAction === 'item' && $productId && method() === 'PUT') {
    $d   = body();
    $qty = (int) ($d['qty'] ?? 0);

    $stmt = $pdo->prepare('SELECT id FROM carts WHERE user_email = ?');
    $stmt->execute([$email]);
    $cart = $stmt->fetch();
    if (!$cart) json(['error' => 'Cart not found'], 404);

    if ($qty <= 0) {
        $pdo->prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?')
            ->execute([$cart['id'], $productId]);
    } else {
        $pdo->prepare('UPDATE cart_items SET qty = ? WHERE cart_id = ? AND product_id = ?')
            ->execute([$qty, $cart['id'], $productId]);
    }
    json(['success' => true]);
}

// DELETE /api/cart/:email/item/:productId
if ($subAction === 'item' && $productId && method() === 'DELETE') {
    $stmt = $pdo->prepare('SELECT id FROM carts WHERE user_email = ?');
    $stmt->execute([$email]);
    $cart = $stmt->fetch();
    if (!$cart) json(['error' => 'Cart not found'], 404);

    $pdo->prepare('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?')
        ->execute([$cart['id'], $productId]);
    json(['success' => true]);
}

// DELETE /api/cart/:email (clear cart)
if (!$subAction && method() === 'DELETE') {
    $stmt = $pdo->prepare('SELECT id FROM carts WHERE user_email = ?');
    $stmt->execute([$email]);
    $cart = $stmt->fetch();
    if ($cart) {
        $pdo->prepare('DELETE FROM cart_items WHERE cart_id = ?')
            ->execute([$cart['id']]);
    }
    json(['success' => true]);
}

notFound();
