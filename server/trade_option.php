<?php
// server/trade_option.php - Buy long option or square off existing options position
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$data = getJsonInput();

$action = isset($data['action']) ? $data['action'] : ''; // BUY or SQUAREOFF
$description = isset($data['description']) ? trim($data['description']) : ''; // e.g. "NIFTY 24350 CE"
$qty = isset($data['quantity']) ? (int)$data['quantity'] : 0;
$premium = isset($data['premium']) ? (float)$data['premium'] : 0.0;
$idx_name = isset($data['index']) ? trim($data['index']) : 'NIFTY'; // NIFTY or BANKNIFTY
$posId = isset($data['posId']) ? $data['posId'] : null;

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

if ($action === 'BUY') {
    if (empty($description) || $qty <= 0 || $premium <= 0) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid option trade parameters"]);
        exit();
    }
} elseif ($action === 'SQUAREOFF') {
    if (!$posId || $qty <= 0 || $premium <= 0) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid squareoff parameters"]);
        exit();
    }
} else {
    http_response_code(400);
    echo json_encode(["error" => "Invalid action specified"]);
    exit();
}

try {
    $db->beginTransaction();
    
    // Fetch User Wallet Balance
    $stmt = $db->prepare("SELECT wallet FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    $wallet = (float)$user['wallet'];
    
    if ($action === 'BUY') {
        $cost = $qty * $premium;
        if ($cost > $wallet) {
            http_response_code(400);
            echo json_encode(["error" => "Insufficient buying power to purchase this options contract."]);
            $db->rollBack();
            exit();
        }
        
        $new_wallet = $wallet - $cost;
        
        // Update user wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Check existing options position for this description
        $stmt = $db->prepare("SELECT id, quantity, avg_premium, margin FROM options_positions WHERE user_id = ? AND description = ?");
        $stmt->execute([$userId, $description]);
        $existing = $stmt->fetch();
        
        if ($existing) {
            $new_qty = (int)$existing['quantity'] + $qty;
            $new_margin = (float)$existing['margin'] + $cost;
            $new_avg = $new_margin / $new_qty;
            
            $stmt = $db->prepare("UPDATE options_positions SET quantity = ?, avg_premium = ?, margin = ? WHERE id = ?");
            $stmt->execute([$new_qty, round($new_avg, 2), $new_margin, $existing['id']]);
        } else {
            $stmt = $db->prepare("INSERT INTO options_positions (user_id, description, quantity, avg_premium, margin, idx_name) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$userId, $description, $qty, $premium, $cost, $idx_name]);
        }
        
        // Log transaction
        $tx_desc = "Bought long option: " . $description;
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'OPTIONS', 'OPTION_BUY', ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $tx_desc, $qty, $premium, $cost, $new_wallet, time() * 1000]);
        
    } else { // SQUAREOFF
        // Fetch existing position
        $stmt = $db->prepare("SELECT id, description, quantity, avg_premium, margin FROM options_positions WHERE user_id = ? AND id = ?");
        $stmt->execute([$userId, $posId]);
        $pos = $stmt->fetch();
        
        if (!$pos) {
            http_response_code(404);
            echo json_encode(["error" => "Active position not found"]);
            $db->rollBack();
            exit();
        }
        
        $payout = $qty * $premium;
        $new_wallet = $wallet + $payout;
        
        // Update user wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Remove options position (in this mock, we always exit full quantity)
        $stmt = $db->prepare("DELETE FROM options_positions WHERE id = ?");
        $stmt->execute([$posId]);
        
        // Log transaction
        $tx_desc = "Squared off position: " . $pos['description'];
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'OPTIONS', 'OPTION_SQUARE_OFF', ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$userId, $tx_desc, $qty, $premium, $payout, $new_wallet, time() * 1000]);
    }
    
    $db->commit();
    echo json_encode(["success" => true, "wallet" => $new_wallet]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "Failed to execute option trade: " . $e->getMessage()]);
}
