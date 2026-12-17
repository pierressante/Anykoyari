<?php
// ════════════════════════════════════════════════════
//  api/seed.php  —  GET /api/seed
//  Seeds the products table with the same default data
//  as seedProducts() in server.js. Safe to call more
//  than once — skips if products already exist.
// ════════════════════════════════════════════════════

if (method() !== 'GET') notFound();

$pdo   = getPDO();
$count = (int) $pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
$force = filter_var($_GET['force'] ?? false, FILTER_VALIDATE_BOOL);

if ($force) {
    $pdo->exec('DELETE FROM products');
    $existingNames = [];
} else {
    $existingNames = array_map('strtolower', $pdo->query('SELECT name FROM products')->fetchAll(PDO::FETCH_COLUMN));
}

$products = [
    // Clay Figurines
    ['Kawaii Sushi Figurine Set',       'A super adorable set of hand-sculpted kawaii sushi clay figurines — onigiri, maki roll, tuna, salmon, and more. Each one has the cutest little face!', 350,  'clay',    '1777351843374.jpg', 1, 0, ['sushi','kawaii','food','set']],
    ['Mixed Character Clay Figurines',  'A charming collection of hand-painted clay characters including cats, Totoro, sushi, and anime-inspired figures. Each piece is one-of-a-kind and made with love.',                  280,  'clay',    '1777351845833.jpg', 1, 1, ['characters','cats','anime','custom']],
    ['Starry Night Art Clay Pieces',    "Inspired by Van Gogh Starry Night — hand-painted clay pieces featuring swirling blues, yellows, and oranges. A wearable masterpiece.",                 320,  'clay',    '1777351848435.jpg', 1, 0, ['art','van gogh','starry night','painting']],
    // Crochet
    ['Crochet Tulip Pot',               'A delightful potted arrangement of crocheted tulips in soft purple and white shades, nestled in a handmade beige crochet pot. A forever-blooming desk companion.',                  450,  'crochet', '1778220067802.jpg', 1, 1, ['tulip','pot','flowers','home decor']],
    ['Crochet Birthday Cake',           'The sweetest little crochet cake topped with cherries, white bobble frosting, a satin bow, and blue piping detail. Perfect as a gift or keepsake decor.',                          380,  'crochet', '1778220070395.jpg', 1, 0, ['cake','gift','birthday','decor']],
    ['Purple Flower Bouquet Keychain',  'A dainty crocheted bouquet keychain made with clusters of purple flowers and green leaves, tied with a white ribbon. Attach it to your bag for a cute floral touch!',              150,  'crochet', '1778220074754.jpg', 1, 1, ['keychain','flowers','purple','accessory']],
    ['Rose & Lavender Wrapped Bouquet', 'A stunning wrapped crochet bouquet featuring pink roses and purple lavender sprigs, presented in elegant white and gold paper wrapping with a satin ribbon.',                        750,  'crochet', '1778220078284.jpg', 1, 1, ['bouquet','roses','lavender','gift']],
    ['Purple & Teal Rose Bouquet',      'A lush crocheted bouquet bursting with purple and teal rose buds nestled among vibrant green leaves. Makes a beautiful everlasting gift.',                                          680,  'crochet', '1778220082182.jpg', 1, 1, ['bouquet','roses','purple','teal']],
    ['Red Rose Crochet Bouquet',        'A romantic bouquet of rich red crochet roses wrapped in a handmade cream crochet sleeve and tied with a white satin ribbon. The perfect gift that never wilts.',                   720,  'crochet', '1778220088846.jpg', 1, 1, ['roses','red','bouquet','romantic']],
    ['Tulip Bouquet',                   'A beautiful hand-wrapped bouquet of crocheted tulips in purple, pink, and white, presented in dreamy pink and cream paper. A heartfelt gift for any occasion.',                     650,  'crochet', '1778220094848.jpg', 1, 1, ['tulips','bouquet','pink','purple']],
    ['Mini Mixed Flower Keychain',      'A tiny crocheted bouquet keychain featuring a colorful mix of miniature flowers in pink, red, yellow, and blue, tied with a delicate white string. So tiny, so cute!',             120,  'crochet', '1778220097773.jpg', 1, 0, ['keychain','mini','flowers','colorful']],
    ['Lavender Stems Bouquet',          'A gorgeous bundle of crocheted lavender stems in soft lilac and deep purple shades. Brings a calming aesthetic to any space — no watering needed!',                                480,  'crochet', '1778220100374.jpg', 1, 0, ['lavender','purple','stems','bouquet']],
    // Additional Clay Figurines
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
$inserted = 0;

foreach ($products as [$name, $desc, $price, $cat, $img, $stock, $custom, $tags]) {
    if (! $force && in_array(strtolower($name), $existingNames, true)) {
        continue;
    }

    $stmt->execute([$name, $desc, $price, $cat, $img, $stock, $custom, json_encode($tags)]);
    $inserted++;
}

$pdo->commit();

if ($inserted === 0) {
    json(['message' => 'No new products to add. Existing seed is already complete.']);
}

json(['message' => $inserted . ' new product(s) seeded successfully.']);
