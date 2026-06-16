<?php
// server/auth.php - Signup and Login Endpoint
require_once __DIR__ . '/config.php';

$data = getJsonInput();
$action = isset($data['action']) ? $data['action'] : '';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

if ($action === 'signup') {
    $name = isset($data['name']) ? trim($data['name']) : '';
    $email = isset($data['email']) ? trim($data['email']) : '';
    $password = isset($data['password']) ? $data['password'] : '';
    
    if (empty($name) || empty($email) || empty($password)) {
        http_response_code(400);
        echo json_encode(["error" => "Please fill in all fields"]);
        exit();
    }
    
    // Check if email already exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        http_response_code(400);
        echo json_encode(["error" => "Email address already registered"]);
        exit();
    }
    
    // Hash password
    $hash = password_hash($password, PASSWORD_DEFAULT);
    
    try {
        $stmt = $db->prepare("INSERT INTO users (name, email, password_hash, wallet) VALUES (?, ?, ?, 500000.0)");
        $stmt->execute([$name, $email, $hash]);
        $userId = $db->lastInsertId();
        
        // Return session info
        echo json_encode([
            "success" => true,
            "user" => [
                "id" => $userId,
                "name" => $name,
                "email" => $email
            ],
            "token" => (string)$userId // Simply return User ID as mock Bearer token
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(["error" => "Failed to create user account: " . $e->getMessage()]);
    }
    
} elseif ($action === 'login') {
    $email = isset($data['email']) ? trim($data['email']) : '';
    $password = isset($data['password']) ? $data['password'] : '';
    
    if (empty($email) || empty($password)) {
        http_response_code(400);
        echo json_encode(["error" => "Please fill in all fields"]);
        exit();
    }
    
    $stmt = $db->prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user || !password_verify($password, $user['password_hash'])) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid email address or password"]);
        exit();
    }
    
    echo json_encode([
        "success" => true,
        "user" => [
            "id" => $user['id'],
            "name" => $user['name'],
            "email" => $user['email']
        ],
        "token" => (string)$user['id'] // Mock token
    ]);
} else {
    http_response_code(400);
    echo json_encode(["error" => "Invalid action specified"]);
}
