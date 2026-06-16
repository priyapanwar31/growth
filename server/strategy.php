<?php
// server/strategy.php - Automated trading bot strategy builder API
require_once __DIR__ . '/config.php';

$userId = requireAuth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $db->prepare("SELECT id, name, rule_trigger AS ruleTrigger, rule_condition AS ruleCondition, rule_value AS ruleValue, rule_action AS ruleAction, is_active AS isActive FROM strategies WHERE user_id = ?");
        $stmt->execute([$userId]);
        $strats = $stmt->fetchAll();
        
        foreach ($strats as &$s) {
            $s['isActive'] = (int)$s['isActive'] === 1;
        }
        
        echo json_encode(["success" => true, "strategies" => $strats]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to fetch strategies: " . $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    $data = getJsonInput();
    $action = isset($data['action']) ? trim($data['action']) : ''; // CREATE, TOGGLE, DELETE
    
    try {
        if ($action === 'CREATE') {
            $name = isset($data['name']) ? trim($data['name']) : '';
            $ruleTrigger = isset($data['ruleTrigger']) ? trim($data['ruleTrigger']) : '';
            $ruleCondition = isset($data['ruleCondition']) ? trim($data['ruleCondition']) : '';
            $ruleValue = isset($data['ruleValue']) ? trim($data['ruleValue']) : '';
            $ruleAction = isset($data['ruleAction']) ? trim($data['ruleAction']) : '';
            
            if (empty($name) || empty($ruleTrigger) || empty($ruleCondition) || empty($ruleValue) || empty($ruleAction)) {
                http_response_code(400);
                echo json_encode(["error" => "Missing strategy configuration parameters"]);
                exit();
            }
            
            $stmt = $db->prepare("INSERT INTO strategies (user_id, name, rule_trigger, rule_condition, rule_value, rule_action, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)");
            $stmt->execute([$userId, $name, $ruleTrigger, $ruleCondition, $ruleValue, $ruleAction]);
            
            echo json_encode(["success" => true, "message" => "Strategy created successfully"]);
            
        } elseif ($action === 'TOGGLE') {
            $stratId = isset($data['id']) ? (int)$data['id'] : null;
            $isActive = isset($data['isActive']) ? ($data['isActive'] ? 1 : 0) : 0;
            
            if (!$stratId) {
                http_response_code(400);
                echo json_encode(["error" => "Strategy ID missing"]);
                exit();
            }
            
            $stmt = $db->prepare("UPDATE strategies SET is_active = ? WHERE id = ? AND user_id = ?");
            $stmt->execute([$isActive, $stratId, $userId]);
            
            echo json_encode(["success" => true, "message" => "Strategy status updated"]);
            
        } elseif ($action === 'DELETE') {
            $stratId = isset($data['id']) ? (int)$data['id'] : null;
            
            if (!$stratId) {
                http_response_code(400);
                echo json_encode(["error" => "Strategy ID missing"]);
                exit();
            }
            
            $stmt = $db->prepare("DELETE FROM strategies WHERE id = ? AND user_id = ?");
            $stmt->execute([$stratId, $userId]);
            
            echo json_encode(["success" => true, "message" => "Strategy deleted"]);
        } else {
            http_response_code(400);
            echo json_encode(["error" => "Invalid action specified"]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to update strategy database: " . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
}
