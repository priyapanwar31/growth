<?php
// server/portfolio.php - Fetch user portfolio summary
require_once __DIR__ . '/config.php';

$userId = requireAuth();

try {
    // 1. Fetch User wallet balance
    $stmt = $db->prepare("SELECT wallet FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) {
        http_response_code(404);
        echo json_encode(["error" => "User not found"]);
        exit();
    }
    $wallet = (float)$user['wallet'];
    
    // 2. Fetch Stock holdings
    $stmt = $db->prepare("SELECT symbol, quantity, avg_buy_price AS avgBuyPrice FROM holdings WHERE user_id = ?");
    $stmt->execute([$userId]);
    $holdings = $stmt->fetchAll();
    
    // Format numeric values
    foreach ($holdings as &$h) {
        $h['quantity'] = (int)$h['quantity'];
        $h['avgBuyPrice'] = (float)$h['avgBuyPrice'];
    }
    
    // 3. Fetch Mutual Funds
    $stmt = $db->prepare("SELECT name, tag, type, amount, invested, current_value AS currentValue, sip_date AS sipDate FROM mutual_funds WHERE user_id = ?");
    $stmt->execute([$userId]);
    $funds = $stmt->fetchAll();
    
    foreach ($funds as &$f) {
        $f['amount'] = (float)$f['amount'];
        $f['invested'] = (float)$f['invested'];
        $f['currentValue'] = (float)$f['currentValue'];
    }
    
    // 4. Fetch Options positions
    $stmt = $db->prepare("SELECT id, description, quantity, avg_premium AS avgPremium, margin, idx_name AS [index] FROM options_positions WHERE user_id = ?");
    $stmt->execute([$userId]);
    $options = $stmt->fetchAll();
    
    foreach ($options as &$o) {
        $o['quantity'] = (int)$o['quantity'];
        $o['avgPremium'] = (float)$o['avgPremium'];
        $o['margin'] = (float)$o['margin'];
    }
    
    // 5. Fetch recent transactions
    $stmt = $db->prepare("SELECT id, category, type, description, quantity, rate, amount, wallet_after AS walletAfter, timestamp FROM transactions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 30");
    $stmt->execute([$userId]);
    $txs = $stmt->fetchAll();
    
    foreach ($txs as &$t) {
        $t['quantity'] = (int)$t['quantity'];
        $t['rate'] = (float)$t['rate'];
        $t['amount'] = (float)$t['amount'];
        $t['walletAfter'] = (float)$t['walletAfter'];
        $t['timestamp'] = (int)$t['timestamp'];
    }
    
    echo json_encode([
        "success" => true,
        "wallet" => $wallet,
        "holdings" => $holdings,
        "funds" => $funds,
        "optionsPositions" => $options,
        "transactions" => $txs
    ]);
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Failed to fetch portfolio: " . $e->getMessage()]);
}
