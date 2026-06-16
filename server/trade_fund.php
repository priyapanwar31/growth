<?php
// server/trade_fund.php - Execute mutual fund buy/redeem order
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$data = getJsonInput();

$action = isset($data['action']) ? $data['action'] : ''; // INVEST or REDEEM
$name = isset($data['name']) ? trim($data['name']) : '';
$tag = isset($data['tag']) ? trim($data['tag']) : '';
$type = isset($data['type']) ? trim($data['type']) : ''; // SIP or LUMPSUM
$amount = isset($data['amount']) ? (float)$data['amount'] : 0.0;
$sip_date = isset($data['sipDate']) ? trim($data['sipDate']) : '10';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

if ($action === 'INVEST') {
    if (empty($name) || $amount <= 0 || !in_array($type, ['SIP', 'LUMPSUM'])) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid investment parameters provided"]);
        exit();
    }
} elseif ($action === 'REDEEM') {
    if (empty($name)) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid redemption parameters provided"]);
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
    
    if ($action === 'INVEST') {
        if ($amount > $wallet) {
            http_response_code(400);
            echo json_encode(["error" => "Insufficient wallet balance to start investment."]);
            $db->rollBack();
            exit();
        }
        
        $new_wallet = $wallet - $amount;
        
        // Update user wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Check existing holding for this fund name
        $stmt = $db->prepare("SELECT id, invested, current_value FROM mutual_funds WHERE user_id = ? AND name = ?");
        $stmt->execute([$userId, $name]);
        $existing = $stmt->fetch();
        
        if ($existing) {
            $new_invested = (float)$existing['invested'] + $amount;
            $new_current = (float)$existing['current_value'] + $amount;
            
            $stmt = $db->prepare("UPDATE mutual_funds SET invested = ?, current_value = ?, type = ?, amount = ? WHERE id = ?");
            $stmt->execute([$new_invested, $new_current, $type, $amount, $existing['id']]);
        } else {
            $stmt = $db->prepare("INSERT INTO mutual_funds (user_id, name, tag, type, amount, invested, current_value, sip_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$userId, $name, $tag, $type, $amount, $amount, $amount, $sip_date]);
        }
        
        // Log transaction
        $desc = ($type === 'SIP' ? "Started SIP in " : "Lumpsum invest in ") . $name;
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'FUNDS', ?, ?, 1, ?, ?, ?, ?)");
        $stmt->execute([$userId, $type === 'SIP' ? 'SIP_START' : 'LUMPSUM', $desc, $amount, $amount, $new_wallet, time() * 1000]);
        
    } else { // REDEEM
        // Check existing holding
        $stmt = $db->prepare("SELECT id, name, current_value FROM mutual_funds WHERE user_id = ? AND name = ?");
        $stmt->execute([$userId, $name]);
        $existing = $stmt->fetch();
        
        if (!$existing) {
            http_response_code(400);
            echo json_encode(["error" => "No active investment found in this fund to redeem."]);
            $db->rollBack();
            exit();
        }
        
        $payout = (float)$existing['current_value'];
        $new_wallet = $wallet + $payout;
        
        // Update wallet
        $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
        $stmt->execute([$new_wallet, $userId]);
        
        // Delete holding
        $stmt = $db->prepare("DELETE FROM mutual_funds WHERE id = ?");
        $stmt->execute([$existing['id']]);
        
        // Log transaction
        $desc = "Redeemed all units in " . $name;
        $stmt = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'FUNDS', 'REDEEM', ?, 1, ?, ?, ?, ?)");
        $stmt->execute([$userId, $desc, $payout, $payout, $new_wallet, time() * 1000]);
    }
    
    $db->commit();
    echo json_encode(["success" => true, "wallet" => $new_wallet]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "Failed to execute fund order: " . $e->getMessage()]);
}
