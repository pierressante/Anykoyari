<?php
// ════════════════════════════════════════════════════
//  api/auth.php
//  POST /api/auth/login      →  login or register
//  GET  /api/auth/user/:email →  look up existing user
// ════════════════════════════════════════════════════

$action = $segs[1] ?? '';   // "login" or "user"

// ── GET /api/auth/user/:email ────────────────────────
if ($action === 'user' && method() === 'GET') {
    $email = strtolower(trim($segs[2] ?? ''));
    if (!$email) json(['error' => 'Email required'], 400);

    $pdo  = getPDO();
    $stmt = $pdo->prepare('SELECT id, name, email FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    if (!$user) json(['error' => 'User not found'], 404);
    json($user);
}

// ── POST /api/auth/login ─────────────────────────────
if ($action === 'login' && method() === 'POST') {
    $data  = body();
    $email = strtolower(trim($data['email'] ?? ''));
    $name  = trim($data['name'] ?? '');

    if (!$email) json(['error' => 'Email required'], 400);

    $pdo  = getPDO();
    $stmt = $pdo->prepare('SELECT id, name, email FROM users WHERE email = ?');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user) {
        // Existing user — return their data
        json($user);
    } else {
        // New user — name is required
        if (!$name) json(['error' => 'Name required for new users'], 400);
        $ins = $pdo->prepare('INSERT INTO users (name, email) VALUES (?, ?)');
        $ins->execute([$name, $email]);
        $id = (int) $pdo->lastInsertId();
        json(['id' => $id, 'name' => $name, 'email' => $email], 201);
    }
}

// ── PUT /api/auth/profile/:userId ────────────────────
if ($action === 'profile' && method() === 'PUT') {
    $userId = (int) ($segs[2] ?? 0);
    if (!$userId) json(['error' => 'User ID required'], 400);

    $data = body();
    $name = trim($data['name'] ?? '');

    if (!$name) json(['error' => 'Name required'], 400);

    $pdo  = getPDO();
    $stmt = $pdo->prepare('UPDATE users SET name = ? WHERE id = ?');
    $stmt->execute([$name, $userId]);
    
    // Return updated user
    $stmt = $pdo->prepare('SELECT id, name, email, created_at FROM users WHERE id = ?');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    if (!$user) json(['error' => 'User not found'], 404);
    json($user);
}

notFound();
