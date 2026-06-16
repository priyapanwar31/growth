<?php
// server/trade_stock.php - Execute stock buy/sell order
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$data = getJsonInput();

$action = isset($data['action']) ? $data['action'] : ''; // BUY or SELL
$symbol = isset($data['symbol']) ? trim($data['symbol']) : '';
$qty = isset($data['quantity']) ? (int)$data['quantity'] : 0;
$rate = isset($data['rate']) ? (float)$data['rate'] : 0.0;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

if (empty($symbol) || $qty <= 0 || $rate <= 0 || !in_array($action, ['BUY', 'SELL'])) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid trade parameters provided"]);
    exit();
}

try {
    $db->beginTransaction();
    
    // Fetch User Wallet Balance
    $stmt = $db->prepare("SELECT wallet FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    $wallet = (float)$user['wallet'];
    
    $total_amount = $qty * $rate;
    $brokerage = $total_amount * 0.0005; // 0.05% brokerage fee
    $total_cost = $total_amount + $brokerage;
    
    if ($action === 'BUY') {
        if ($total_cost > $wallet) {
            http_response_code(400);
            echo json_encode(["error" => "Insufficient wallet balance (including 0.05% brokerage fee) to execute purchase."]);
            $db->rollBack();
            exit();
        }
        
        $new_wallet = $wallet - $total_cost;
        
        // Update user wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Update stock holdings
        $stmt = $db->prepare("SELECT id, quantity, avg_buy_price FROM holdings WHERE user_id = ? AND symbol = ?");
        $stmt->execute([$userId, $symbol]);
        $existing = $stmt->fetch();
        
        if ($existing) {
            $new_qty = (int)$existing['quantity'] + $qty;
            $new_avg = ((int)$existing['quantity'] * (float)$existing['avg_buy_price'] + $total_amount) / $new_qty;
            
            $stmt = $db->prepare("UPDATE holdings SET quantity = ?, avg_buy_price = ? WHERE id = ?");
            $stmt->execute([$new_qty, round($new_avg, 2), $existing['id']]);
        } else {
            $stmt = $db->prepare("INSERT INTO holdings (user_id, symbol, quantity, avg_buy_price) VALUES (?, ?, ?, ?)");
            $stmt->execute([$userId, $symbol, $qty, $rate]);
        }
        
        // Log transaction
        $desc = "Bought " . $qty . " shares of " . $symbol . " (incl. 0.05% fee)";
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'STOCKS', 'BUY', ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $desc, $qty, $rate, $total_cost, $new_wallet, time() * 1000]);
        
    } else { // SELL
        // Check existing holdings
        $stmt = $db->prepare("SELECT id, quantity FROM holdings WHERE user_id = ? AND symbol = ?");
        $stmt->execute([$userId, $symbol]);
        $existing = $stmt->fetch();
        
        $owned_qty = $existing ? (int)$existing['quantity'] : 0;
        if ($qty > $owned_qty) {
            http_response_code(400);
            echo json_encode(["error" => "Insufficient shares owned. You only own " . $owned_qty . " shares of " . $symbol]);
            $db->rollBack();
            exit();
        }
        
        $brokerage = $total_amount * 0.0005; // 0.05% brokerage fee
        $net_credit = $total_amount - $brokerage;
        $new_wallet = $wallet + $net_credit;
        
        // Update wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Update holdings
        if ($qty === $owned_qty) {
            $stmt = $db->prepare("DELETE FROM holdings WHERE id = ?");
            $stmt->execute([$existing['id']]);
        } else {
            $new_qty = $owned_qty - $qty;
            $stmt = $db->prepare("UPDATE holdings SET quantity = ? WHERE id = ?");
            $stmt->execute([$new_qty, $existing['id']]);
        }
        
        // Log transaction
        $desc = "Sold " . $qty . " shares of " . $symbol . " (after 0.05% fee)";
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'STOCKS', 'SELL', ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $desc, $qty, $rate, $net_credit, $new_wallet, time() * 1000]);
    }
    
    $db->commit();
    echo json_encode(["success" => true, "wallet" => $new_wallet]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "Failed to execute stock order: " . $e->getMessage()]);
}
