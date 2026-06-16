<?php
// server/simulate_month.php - Process monthly SIP deductions & compound fund returns
require_once __DIR__ . '/config.php';

$userId = requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

try {
    $db->beginTransaction();
    
    // 1. Fetch User wallet balance
    $stmt = $db->prepare("SELECT wallet FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    $wallet = (float)$user['wallet'];
    
    // 2. Fetch active SIPs
    $stmt = $db->prepare("SELECT id, name, amount FROM mutual_funds WHERE user_id = ? AND type = 'SIP'");
    $stmt->execute([$userId]);
    $sips = $stmt->fetchAll();
    
    $total_sip_deduction = 0;
    foreach ($sips as $s) {
        $total_sip_deduction += (float)$s['amount'];
    }
    
    if ($total_sip_deduction > $wallet) {
        http_response_code(400);
        echo json_encode(["error" => "Insufficient cash balance in wallet to process monthly SIP deductions of " . $total_sip_deduction]);
        $db->rollBack();
        exit();
    }
    
    $new_wallet = $wallet - $total_sip_deduction;
    
    // Update user wallet
    $stmt = $db->prepare("UPDATE users SET wallet = ? WHERE id = ?");
    $stmt->execute([$new_wallet, $userId]);
    
    // 3. Fetch all mutual funds (both SIP and LUMPSUM) to apply growth
    $stmt = $db->prepare("SELECT id, name, type, amount, invested, current_value FROM mutual_funds WHERE user_id = ?");
    $stmt->execute([$userId]);
    $all_funds = $stmt->fetchAll();
    
    $update_mf = $db->prepare("UPDATE mutual_funds SET invested = ?, current_value = ? WHERE id = ?");
    $insert_tx = $db->prepare("INSERT INTO transactions (user_id, category, type, description, quantity, rate, amount, wallet_after, timestamp) VALUES (?, 'FUNDS', 'SIP_AUTO', ?, 1, ?, ?, ?, ?)");
    
    $current_wallet_tracker = $wallet;
    foreach ($all_funds as $index => $fund) {
        $fundId = $fund['id'];
        $is_sip = $fund['type'] === 'SIP';
        $payment = $is_sip ? (float)$fund['amount'] : 0.0;
        
        // Apply random compound monthly return: +1.2% to +3.8%
        $growth = 1.0 + (mt_rand() / mt_getrandmax() * 0.026 + 0.012);
        
        $new_invested = (float)$fund['invested'] + $payment;
        $new_current = ((float)$fund['current_value'] + $payment) * $growth;
        
        $update_mf->execute([
            $new_invested,
            round($new_current, 0),
            $fundId
        ]);
        
        // Log transaction for each SIP paid
        if ($is_sip) {
            $current_wallet_tracker -= $payment;
            $desc = "Monthly SIP deduction for " . $fund['name'];
            $insert_tx->execute([
                $userId,
                $desc,
                $payment,
                $payment,
                $current_wallet_tracker,
                time() * 1000 + $index // unique offset
            ]);
        }
    }
    
    $db->commit();
    echo json_encode(["success" => true, "wallet" => $new_wallet]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "Failed to simulate month: " . $e->getMessage()]);
}
