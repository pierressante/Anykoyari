<?php
// ════════════════════════════════════════════════════
// Initialize database - run once
// Visit: http://localhost/anykoyari/api/init-db.php
// ════════════════════════════════════════════════════

header('Content-Type: application/json');

try {
    // Connect without specifying database
    $pdo = new PDO(
        'mysql:host=localhost;charset=utf8mb4',
        'root',
        ''
    );
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Create database
    $pdo->exec('CREATE DATABASE IF NOT EXISTS anykoyari
      CHARACTER SET utf8mb4
      COLLATE utf8mb4_unicode_ci');

    // Select database
    $pdo->exec('USE anykoyari');

    // ── users table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS users (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name       VARCHAR(255)        NOT NULL,
      email      VARCHAR(255)        NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB');

    // ── products table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS products (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name          VARCHAR(255)              NOT NULL,
      `desc`        TEXT                      NOT NULL,
      price         DECIMAL(10,2)             NOT NULL,
      category      ENUM("clay","crochet")    NOT NULL,
      image         VARCHAR(500)              NOT NULL,
      in_stock      TINYINT(1) DEFAULT 1,
      customizable  TINYINT(1) DEFAULT 0,
      tags          JSON,
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB');

    // ── orders table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS orders (
      id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id       INT UNSIGNED,
      order_ref     VARCHAR(50)  NOT NULL UNIQUE,
      first_name    VARCHAR(255) NOT NULL,
      last_name     VARCHAR(255) NOT NULL,
      email         VARCHAR(255) NOT NULL,
      phone         VARCHAR(20)  NOT NULL,
      address       TEXT         NOT NULL,
      city          VARCHAR(100) NOT NULL,
      baranggay     VARCHAR(100) NOT NULL,
      zip_code      VARCHAR(10)  NOT NULL,
      notes         TEXT,
      shipping_method ENUM("standard", "express", "pickup") DEFAULT "standard",
      payment_method  ENUM("gcash", "maya", "cod", "bank") DEFAULT "gcash",
      order_status    ENUM("pending", "confirmed", "shipped", "delivered", "cancelled") DEFAULT "pending",
      subtotal      DECIMAL(10,2) NOT NULL,
      shipping_cost DECIMAL(10,2) NOT NULL DEFAULT 0,
      tax           DECIMAL(10,2) NOT NULL DEFAULT 0,
      total_amount  DECIMAL(10,2) NOT NULL,
      proof_of_payment VARCHAR(500),
      created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      INDEX idx_user_id (user_id),
      INDEX idx_email (email),
      INDEX idx_status (order_status),
      INDEX idx_created (created_at)
    ) ENGINE=InnoDB');

    // ── order_items table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS order_items (
      id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      order_id     INT UNSIGNED NOT NULL,
      product_id   INT UNSIGNED NOT NULL,
      product_name VARCHAR(255) NOT NULL,
      product_price DECIMAL(10,2) NOT NULL,
      quantity     INT UNSIGNED NOT NULL DEFAULT 1,
      total_price  DECIMAL(10,2) NOT NULL,
      category     ENUM("clay","crochet") DEFAULT "clay",
      custom_color VARCHAR(100) DEFAULT NULL,
      custom_notes TEXT DEFAULT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB');

    // ── carts table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS carts (
      id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_email VARCHAR(255) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (user_email) REFERENCES users(email)
        ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB');

    // ── cart_items table ──
    $pdo->exec('CREATE TABLE IF NOT EXISTS cart_items (
      id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      cart_id      INT UNSIGNED NOT NULL,
      product_id   INT UNSIGNED NOT NULL,
      qty          INT UNSIGNED NOT NULL DEFAULT 1,
      custom_color VARCHAR(100) DEFAULT NULL,
      custom_notes TEXT          DEFAULT NULL,
      UNIQUE KEY uq_cart_product (cart_id, product_id),
      FOREIGN KEY (cart_id)    REFERENCES carts(id)    ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB');

    // ── Auto-seed products ──
    $count = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    $seeded = 0;

    if ($count === 0) {
        $products = [
            ['Kawaii Sushi Figurine Set',       'A super adorable set of hand-sculpted kawaii sushi clay figurines — onigiri, maki roll, tuna, salmon, and more. Each one has the cutest little face!', 350,  'clay',    '1777351843374.jpg', 1, 0, ['sushi','kawaii','food','set']],
            ['Mixed Character Clay Figurines',  'A charming collection of hand-painted clay characters including cats, Totoro, sushi, and anime-inspired figures. Each piece is one-of-a-kind and made with love.',                  280,  'clay',    '1777351845833.jpg', 1, 1, ['characters','cats','anime','custom']],
            ['Starry Night Art Clay Pieces',    "Inspired by Van Gogh Starry Night — hand-painted clay pieces featuring swirling blues, yellows, and oranges. A wearable masterpiece.",                 320,  'clay',    '1777351848435.jpg', 1, 0, ['art','van gogh','starry night','painting']],
            ['Crochet Tulip Pot',               'A delightful potted arrangement of crocheted tulips in soft purple and white shades, nestled in a handmade beige crochet pot. A forever-blooming desk companion.',                  450,  'crochet', '1778220067802.jpg', 1, 1, ['tulip','pot','flowers','home decor']],
            ['Crochet Birthday Cake',           'The sweetest little crochet cake topped with cherries, white bobble frosting, a satin bow, and blue piping detail. Perfect as a gift or keepsake decor.',                          380,  'crochet', '1778220070395.jpg', 1, 0, ['cake','gift','birthday','decor']],
            ['Purple Flower Bouquet Keychain',  'A dainty crocheted bouquet keychain made with clusters of purple flowers and green leaves, tied with a white ribbon. Attach it to your bag for a cute floral touch!',              150,  'crochet', '1778220074754.jpg', 1, 1, ['keychain','flowers','purple','accessory']],
            ['Rose & Lavender Wrapped Bouquet', 'A stunning wrapped crochet bouquet featuring pink roses and purple lavender sprigs, presented in elegant white and gold paper wrapping with a satin ribbon.',                        750,  'crochet', '1778220078284.jpg', 1, 1, ['bouquet','roses','lavender','gift']],
            ['Purple & Teal Rose Bouquet',      'A lush crocheted bouquet bursting with purple and teal rose buds nestled among vibrant green leaves. Makes a beautiful everlasting gift.',                                          680,  'crochet', '1778220082182.jpg', 1, 1, ['bouquet','roses','purple','teal']],
            ['Red Rose Crochet Bouquet',        'A romantic bouquet of rich red crochet roses wrapped in a handmade cream crochet sleeve and tied with a white satin ribbon. The perfect gift that never wilts.',                   720,  'crochet', '1778220088846.jpg', 1, 1, ['roses','red','bouquet','romantic']],
            ['Tulip Bouquet',                   'A beautiful hand-wrapped bouquet of crocheted tulips in purple, pink, and white, presented in dreamy pink and cream paper. A heartfelt gift for any occasion.',                     650,  'crochet', '1778220094848.jpg', 1, 1, ['tulips','bouquet','pink','purple']],
            ['Mini Mixed Flower Keychain',      'A tiny crocheted bouquet keychain featuring a colorful mix of miniature flowers in pink, red, yellow, and blue, tied with a delicate white string. So tiny, so cute!',             120,  'crochet', '1778220097773.jpg', 1, 0, ['keychain','mini','flowers','colorful']],
            ['Lavender Stems Bouquet',          'A gorgeous bundle of crocheted lavender stems in soft lilac and deep purple shades. Brings a calming aesthetic to any space — no watering needed!',                                480,  'crochet', '1778220100374.jpg', 1, 0, ['lavender','purple','stems','bouquet']],
            ['Cow Pattern Coaster',             'A charming clay coaster featuring a classic black-and-white cow pattern. Perfect for protecting your table while adding a cute touch to your desk or coffee table.',                                 280,  'clay',    '18054385435135.jpg', 1, 0, ['coaster','cow','home decor','drinkware']],
            ['Cat Face Figurine Set',           'An adorable collection of 4 hand-painted clay cat faces with unique expressions and colors. Each little cat has its own personality—perfect for collectors or decoration!',             320,  'clay',    '18546543513354.png', 1, 0, ['characters','cats','figurines','set']],
            ['Daisy Wall Art with Frame',       'A delightful clay wall art featuring fresh white daisies in a pink vase, beautifully framed in a wavy red border. Brings cheerful floral elegance to any room.',                      380,  'clay',    '18656484854351.png', 1, 1, ['art','flowers','wall decor','daisy']],
            ['Tissue Box Holder',               'A fun and functional clay tissue box holder with a playful pink and blue checkered pattern. Adds a pop of color and charm to your bedroom or living space.',                         250,  'clay',    '18884335184635.png', 1, 0, ['holder','home decor','functional','checkered']],
        ];

        $stmt = $pdo->prepare(
            'INSERT INTO products (name, `desc`, price, category, image, in_stock, customizable, tags)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );

        $pdo->beginTransaction();
        foreach ($products as [$name, $desc, $price, $cat, $img, $stock, $custom, $tags]) {
            $stmt->execute([$name, $desc, $price, $cat, $img, $stock, $custom, json_encode($tags)]);
            $seeded++;
        }
        $pdo->commit();
    }

    echo json_encode([
        'success' => true,
        'message' => 'Database initialized successfully',
        'products_seeded' => $seeded
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
