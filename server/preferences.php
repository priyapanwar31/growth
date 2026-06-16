<?php
// server/preferences.php - User specific settings API
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $db->prepare("SELECT theme, chart_type AS chartType, selected_indicators AS selectedIndicators FROM user_preferences WHERE user_id = ?");
        $stmt->execute([$userId]);
        $pref = $stmt->fetch();
        
        // If no preferences yet, insert default
        if (!$pref) {
            $stmt = $db->prepare("INSERT INTO user_preferences (user_id, theme, chart_type, selected_indicators) VALUES (?, 'dark', 'candlestick', '[]')");
            $stmt->execute([$userId]);
            $pref = [
                "theme" => "dark",
                "chartType" => "candlestick",
                "selectedIndicators" => "[]"
            ];
        }
        
        $pref['selectedIndicators'] = json_decode($pref['selectedIndicators'], true) ?: [];
        echo json_encode(["success" => true, "preferences" => $pref]);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to fetch user preferences: " . $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = getJsonInput();
    
    $theme = isset($data['theme']) ? trim($data['theme']) : 'dark';
    $chartType = isset($data['chartType']) ? trim($data['chartType']) : 'candlestick';
    $indicators = isset($data['selectedIndicators']) ? $data['selectedIndicators'] : [];
    
    $indicators_json = json_encode($indicators);
    
    try {
        $stmt = $db->prepare("INSERT INTO user_preferences (user_id, theme, chart_type, selected_indicators) 
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET theme = excluded.theme, chart_type = excluded.chart_type, selected_indicators = excluded.selected_indicators");
        $stmt->execute([$userId, $theme, $chartType, $indicators_json]);
        
        echo json_encode(["success" => true, "message" => "Preferences updated successfully"]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to save user preferences: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
}
