<?php
// ════════════════════════════════════════════════════
//  api/orders.php
//  POST   /api/orders           →  create order
//  GET    /api/orders           →  get all orders (admin)
//  GET    /api/orders/:id       →  get single order (admin)
//  PUT    /api/orders/:id       →  update order status (admin)
// ════════════════════════════════════════════════════

$pdo = getPDO();
$id  = isset($segs[1]) ? (int) $segs[1] : null;

// ── POST /api/orders ─ Create a new order ───────────
if (!$id && method() === 'POST') {
    $data = body();
    
    // Validate required fields
    if (empty($data['contact']['email']) || empty($data['contact']['firstName'])) {
        json(['error' => 'Missing required contact information'], 400);
    }
    
    try {
        $pdo->beginTransaction();
        
        // Generate order reference
        $orderRef = 'AKJ-' . date('YmdHis') . rand(1000, 9999);
        
        // Handle proof of payment file
        $proofOfPayment = null;
        if (!empty($data['payment']['proofFile'])) {
            $base64Data = $data['payment']['proofFile'];
            // Remove data:image/...;base64, prefix
            if (strpos($base64Data, 'data:') === 0) {
                $base64Data = preg_replace('#^data:image/\w+;base64,#i', '', $base64Data);
            }
            
            $imageData = base64_decode($base64Data);
            if ($imageData !== false) {
                // Create uploads directory if it doesn't exist
                $uploadsDir = __DIR__ . '/../uploads/proofs/';
                if (!is_dir($uploadsDir)) {
                    mkdir($uploadsDir, 0755, true);
                }
                
                // Generate filename
                $fileExt = $data['payment']['proofFileName'] ?? 'proof_' . time() . '.jpg';
                $fileName = preg_replace('/[^a-zA-Z0-9._-]/', '_', $fileExt);
                $filePath = $uploadsDir . $fileName;
                
                // Save file
                if (file_put_contents($filePath, $imageData)) {
                    $proofOfPayment = 'uploads/proofs/' . $fileName;
                }
            }
        }
        
        // Create order
        $stmt = $pdo->prepare('
            INSERT INTO orders (
                order_ref, user_id, first_name, last_name, email, phone,
                address, city, baranggay, zip_code, notes,
                shipping_method, payment_method, proof_of_payment,
                subtotal, shipping_cost, tax, total_amount, order_status
            ) VALUES (
                :order_ref, :user_id, :first_name, :last_name, :email, :phone,
                :address, :city, :baranggay, :zip_code, :notes,
                :shipping_method, :payment_method, :proof_of_payment,
                :subtotal, :shipping_cost, :tax, :total_amount, :order_status
            )
        ');
        
        // Combine shipping notes and customization notes
        $notesArray = [];
        if (!empty($data['shipping']['notes'])) {
            $notesArray[] = $data['shipping']['notes'];
        }
        if (!empty($data['customizationNotes'])) {
            $notesArray[] = $data['customizationNotes'];
        }
        $combinedNotes = implode("\n---\n", $notesArray);
        
        $stmt->execute([
            ':order_ref' => $orderRef,
            ':user_id' => !empty($data['userId']) ? (int)$data['userId'] : null,
            ':first_name' => $data['contact']['firstName'] ?? '',
            ':last_name' => $data['contact']['lastName'] ?? '',
            ':email' => $data['contact']['email'],
            ':phone' => $data['contact']['phone'] ?? '',
            ':address' => $data['shipping']['address'] ?? '',
            ':city' => $data['shipping']['city'] ?? '',
            ':baranggay' => $data['shipping']['baranggay'] ?? '',
            ':zip_code' => $data['shipping']['zip'] ?? '',
            ':notes' => $combinedNotes,
            ':shipping_method' => $data['shipping']['method'] ?? 'standard',
            ':payment_method' => $data['payment']['method'] ?? 'gcash',
            ':proof_of_payment' => $proofOfPayment,
            ':subtotal' => (float)str_replace(',', '', $data['totals']['subtotal'] ?? 0),
            ':shipping_cost' => (float)str_replace(',', '', $data['totals']['shipping'] ?? 0),
            ':tax' => (float)str_replace(',', '', $data['totals']['tax'] ?? 0),
            ':total_amount' => (float)str_replace(',', '', $data['totals']['total'] ?? 0),
            ':order_status' => 'pending'
        ]);
        
        $orderId = (int)$pdo->lastInsertId();
        
        // Add order items
        if (!empty($data['items']) && is_array($data['items'])) {
            $itemStmt = $pdo->prepare('
                INSERT INTO order_items (
                    order_id, product_id, product_name, product_price,
                    quantity, total_price, category, custom_color, custom_notes
                ) VALUES (
                    :order_id, :product_id, :product_name, :product_price,
                    :quantity, :total_price, :category, :custom_color, :custom_notes
                )
            ');
            
            foreach ($data['items'] as $item) {
                $itemPrice = (float)($item['price'] ?? 0);
                $itemQty = (int)($item['qty'] ?? 1);
                $itemTotal = $itemPrice * $itemQty;
                
                $itemStmt->execute([
                    ':order_id' => $orderId,
                    ':product_id' => (int)($item['id'] ?? 0),
                    ':product_name' => $item['name'] ?? 'Unknown Product',
                    ':product_price' => $itemPrice,
                    ':quantity' => $itemQty,
                    ':total_price' => $itemTotal,
                    ':category' => $item['category'] ?? 'clay',
                    ':custom_color' => $item['customColor'] ?? null,
                    ':custom_notes' => $item['customNotes'] ?? null
                ]);
            }
        }
        
        $pdo->commit();
        
        json([
            'success' => true,
            'orderId' => $orderId,
            'orderRef' => $orderRef,
            'message' => 'Order created successfully'
        ], 201);
        
    } catch (Exception $e) {
        $pdo->rollBack();
        json(['error' => 'Failed to create order: ' . $e->getMessage()], 500);
    }
}

// ── GET /api/orders ─ Get all orders (admin) or filter by user_id/email ────────
if (!$id && method() === 'GET') {
    try {
        // Check for filtering
        $userId = isset($_GET['userId']) ? (int)$_GET['userId'] : null;
        $email = isset($_GET['email']) ? $_GET['email'] : null;
        $orderRef = isset($_GET['orderRef']) ? $_GET['orderRef'] : null;
        
        if ($userId) {
            // Filter by user ID (user viewing their own orders)
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC');
            $stmt->execute([$userId]);
            $rows = $stmt->fetchAll();
        } else if ($email && $orderRef) {
            // Filter by email and order reference (guest tracking)
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE email = ? AND order_ref = ?');
            $stmt->execute([$email, $orderRef]);
            $rows = $stmt->fetchAll();
        } else if ($email) {
            // Filter by email only
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE email = ? ORDER BY created_at DESC');
            $stmt->execute([$email]);
            $rows = $stmt->fetchAll();
        } else {
            // Get all orders (admin)
            $query = 'SELECT * FROM orders ORDER BY created_at DESC';
            $rows = $pdo->query($query)->fetchAll();
        }
        
        $orders = array_map(function($order) use ($pdo) {
            // Get order items
            $itemStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
            $itemStmt->execute([$order['id']]);
            $itemsData = $itemStmt->fetchAll();
            
            // Format items with camelCase
            $items = array_map(function($item) {
                return [
                    'id' => (int)$item['id'],
                    'orderId' => (int)$item['order_id'],
                    'productId' => (int)$item['product_id'],
                    'productName' => $item['product_name'],
                    'productPrice' => (float)$item['product_price'],
                    'quantity' => (int)$item['quantity'],
                    'totalPrice' => (float)$item['total_price'],
                    'category' => $item['category'],
                    'customColor' => $item['custom_color'],
                    'customNotes' => $item['custom_notes'],
                ];
            }, $itemsData);
            
            return [
                'id' => (int)$order['id'],
                'userId' => $order['user_id'] ? (int)$order['user_id'] : null,
                'orderRef' => $order['order_ref'],
                'firstName' => $order['first_name'],
                'lastName' => $order['last_name'],
                'email' => $order['email'],
                'phone' => $order['phone'],
                'address' => $order['address'],
                'city' => $order['city'],
                'baranggay' => $order['baranggay'],
                'zipCode' => $order['zip_code'],
                'notes' => $order['notes'],
                'customizationNotes' => $order['notes'],
                'shippingMethod' => $order['shipping_method'],
                'paymentMethod' => $order['payment_method'],
                'proofOfPayment' => $order['proof_of_payment'],
                'orderStatus' => $order['order_status'],
                'subtotal' => (float)$order['subtotal'],
                'shippingCost' => (float)$order['shipping_cost'],
                'tax' => (float)$order['tax'],
                'totalAmount' => (float)$order['total_amount'],
                'items' => $items,
                'createdAt' => $order['created_at'],
                'updatedAt' => $order['updated_at']
            ];
        }, $rows);
        
        json($orders);
        
    } catch (Exception $e) {
        json(['error' => 'Failed to fetch orders: ' . $e->getMessage()], 500);
    }
}

// ── GET /api/orders/:id ─ Get single order ──────────
if ($id && method() === 'GET') {
    try {
        $stmt = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        $order = $stmt->fetch();
        
        if (!$order) {
            json(['error' => 'Order not found'], 404);
        }
        
        // Get order items
        $itemStmt = $pdo->prepare('SELECT * FROM order_items WHERE order_id = ?');
        $itemStmt->execute([$id]);
        $itemsData = $itemStmt->fetchAll();
        
        // Format items with camelCase
        $items = array_map(function($item) {
            return [
                'id' => (int)$item['id'],
                'orderId' => (int)$item['order_id'],
                'productId' => (int)$item['product_id'],
                'productName' => $item['product_name'],
                'productPrice' => (float)$item['product_price'],
                'quantity' => (int)$item['quantity'],
                'totalPrice' => (float)$item['total_price'],
                'category' => $item['category'],
                'customColor' => $item['custom_color'],
                'customNotes' => $item['custom_notes'],
            ];
        }, $itemsData);
        
        $result = [
            'id' => (int)$order['id'],
            'userId' => $order['user_id'] ? (int)$order['user_id'] : null,
            'orderRef' => $order['order_ref'],
            'firstName' => $order['first_name'],
            'lastName' => $order['last_name'],
            'email' => $order['email'],
            'phone' => $order['phone'],
            'address' => $order['address'],
            'city' => $order['city'],
            'baranggay' => $order['baranggay'],
            'zipCode' => $order['zip_code'],
            'notes' => $order['notes'],
            'customizationNotes' => $order['notes'],
            'shippingMethod' => $order['shipping_method'],
            'paymentMethod' => $order['payment_method'],
            'orderStatus' => $order['order_status'],
            'subtotal' => (float)$order['subtotal'],
            'shippingCost' => (float)$order['shipping_cost'],
            'tax' => (float)$order['tax'],
            'totalAmount' => (float)$order['total_amount'],
            'proofOfPayment' => $order['proof_of_payment'],
            'items' => $items,
            'createdAt' => $order['created_at'],
            'updatedAt' => $order['updated_at']
        ];
        
        json($result);
        
    } catch (Exception $e) {
        json(['error' => 'Failed to fetch order: ' . $e->getMessage()], 500);
    }
}

// ── PUT /api/orders/:id ─ Update order status ───────
if ($id && method() === 'PUT') {
    $data = body();
    
    if (empty($data['orderStatus'])) {
        json(['error' => 'Missing order status'], 400);
    }
    
    try {
        $stmt = $pdo->prepare('UPDATE orders SET order_status = ?, updated_at = NOW() WHERE id = ?');
        $stmt->execute([$data['orderStatus'], $id]);
        
        if ($stmt->rowCount() === 0) {
            json(['error' => 'Order not found'], 404);
        }
        
        json(['success' => true, 'message' => 'Order updated successfully']);
        
    } catch (Exception $e) {
        json(['error' => 'Failed to update order: ' . $e->getMessage()], 500);
    }
}

// ── DELETE /api/orders/:id ─ Delete order ──────────
if ($id && method() === 'DELETE') {
    try {
        $pdo->beginTransaction();
        
        // Delete order items first
        $stmt = $pdo->prepare('DELETE FROM order_items WHERE order_id = ?');
        $stmt->execute([$id]);
        
        // Delete order
        $stmt = $pdo->prepare('DELETE FROM orders WHERE id = ?');
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() === 0) {
            $pdo->rollBack();
            json(['error' => 'Order not found'], 404);
        }
        
        $pdo->commit();
        json(['success' => true, 'message' => 'Order deleted successfully']);
        
    } catch (Exception $e) {
        $pdo->rollBack();
        json(['error' => 'Failed to delete order: ' . $e->getMessage()], 500);
    }
}

notFound();
