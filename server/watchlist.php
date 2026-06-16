<?php
// server/watchlist.php - Watchlist management API
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $db->prepare("SELECT symbol FROM watchlists WHERE user_id = ?");
        $stmt->execute([$userId]);
        $symbols = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo json_encode(["success" => true, "watchlist" => $symbols]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to fetch watchlist: " . $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = getJsonInput();
    $action = isset($data['action']) ? trim($data['action']) : ''; // ADD or REMOVE
    $symbol = isset($data['symbol']) ? trim(strtoupper($data['symbol'])) : '';
    
    if (empty($symbol) || !in_array($action, ['ADD', 'REMOVE'])) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid parameters"]);
        exit();
    }
    
    try {
        if ($action === 'ADD') {
            // Check if already in watchlist
            $stmt = $db->prepare("SELECT id FROM watchlists WHERE user_id = ? AND symbol = ?");
            $stmt->execute([$userId, $symbol]);
            if ($stmt->fetch()) {
                echo json_encode(["success" => true, "message" => "Already in watchlist"]);
                exit();
            }
            
            $stmt = $db->prepare("INSERT INTO watchlists (user_id, symbol) VALUES (?, ?)");
            $stmt->execute([$userId, $symbol]);
            echo json_encode(["success" => true, "message" => "Added to watchlist"]);
        } else { // REMOVE
            $stmt = $db->prepare("DELETE FROM watchlists WHERE user_id = ? AND symbol = ?");
            $stmt->execute([$userId, $symbol]);
            echo json_encode(["success" => true, "message" => "Removed from watchlist"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to update watchlist: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
}
