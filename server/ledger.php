<?php
// server/ledger.php - Fetch full transactions history
require_once __DIR__ . '/config.php';

$userId = requireAuth();

try {
    $stmt = $db->prepare("SELECT id, category, type, description, quantity, rate, amount, wallet_after AS walletAfter, timestamp FROM transactions WHERE user_id = ? ORDER BY timestamp DESC");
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
        "transactions" => $txs
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Failed to fetch transaction logs: " . $e->getMessage()]);
}
?>
