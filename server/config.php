<?php
// server/config.php - Shared configuration, DB connection, and headers

// CORS and Response headers
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database config
$db_file = __DIR__ . '/database.db';

try {
    $db = new PDO("sqlite:" . $db_file);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed: " . $e->getMessage()]);
    exit();
}

// Utility function to get request body (JSON)
function getJsonInput() {
    $raw = file_get_contents("php://input");
    return json_decode($raw, true) ?: [];
}

// Simple Token validation helper
// In this mock, we use User ID directly or pass an authorization token
function getAuthenticatedUserId() {
    $headers = apache_request_headers();
    $auth = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    
    // Support bearer token (e.g. "Bearer <user_id>")
    if (preg_match('/Bearer\s+(\d+)/i', $auth, $matches)) {
        return (int)$matches[1];
    }
    
    // Fallback if client sends raw user_id in header
    if (isset($headers['X-User-Id'])) {
        return (int)$headers['X-User-Id'];
    }

    // Fallback to GET/POST parameter if headers are tricky (safe for simple setups)
    if (isset($_REQUEST['user_id'])) {
        return (int)$_REQUEST['user_id'];
    }
    
    return null;
}

function requireAuth() {
    $userId = getAuthenticatedUserId();
    if (!$userId) {
        http_response_code(401);
        echo json_encode(["error" => "Unauthorized access. User ID missing or invalid."]);
        exit();
    }
    return $userId;
}
