<?php
// server/market.php - Live simulated stock & index prices
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

try {
    // Fetch all current prices
    $stmt = $db->query("SELECT * FROM market_prices");
    $prices = $stmt->fetchAll();
    
    $now = time();
    $needs_update = false;
    $time_elapsed = 0;
    
    // Check if we need to update (if last updated is > 2 seconds ago)
    if (!empty($prices)) {
        $last_update = (int)$prices[0]['last_updated'];
        $time_elapsed = $now - $last_update;
        if ($time_elapsed >= 3) {
            $needs_update = true;
        }
    }
    
    if ($needs_update) {
        $db->beginTransaction();
        
        $update_stmt = $db->prepare("UPDATE market_prices SET price = ?, chg = ?, is_up = ?, last_updated = ? WHERE symbol = ?");
        
        foreach ($prices as &$p) {
            $symbol = $p['symbol'];
            $old_price = (float)$p['price'];
            
            // Generate minor random delta
            // Nifty/Indices fluctuate slightly less, stocks slightly more
            $is_index = in_array($symbol, ['NIFTY', 'BANKNIFTY', 'SENSEX']);
            $max_delta = $is_index ? 0.003 : 0.008;
            
            $delta = (mt_rand() / mt_getrandmax() - 0.48) * $max_delta; // slight positive bias
            $new_price = max(10.0, $old_price * (1.0 + $delta));
            
            $chg_val = $delta * 100;
            $chg_str = sprintf("%.2f%%", $chg_val);
            if ($chg_val >= 0) $chg_str = "+" . $chg_str;
            
            $is_up = $delta >= 0 ? 1 : 0;
            
            $update_stmt->execute([
                round($new_price, 2),
                $chg_str,
                $is_up,
                $now,
                $symbol
            ]);
            
            // Update local array reference to return fresh data
            $p['price'] = round($new_price, 2);
            $p['chg'] = $chg_str;
            $p['is_up'] = $is_up;
            $p['last_updated'] = $now;
        }
        
        $db->commit();
    }
    
    // Format JSON output
    $stocks_list = [];
    $index_vals = [];
    
    // Hardcoded helper mapper for full names
    $names_map = [
        'RELIANCE' => 'Reliance Industries',
        'TCS' => 'Tata Consultancy Services',
        'HDFCBANK' => 'HDFC Bank',
        'INFY' => 'Infosys',
        'SBI' => 'State Bank of India',
        'TATAMOTORS' => 'Tata Motors',
    ];
    
    foreach ($prices as $p) {
        $symbol = $p['symbol'];
        $val = (float)$p['price'];
        $chg = $p['chg'];
        $up = (int)$p['is_up'] === 1;
        
        if (in_array($symbol, ['NIFTY', 'BANKNIFTY', 'SENSEX'])) {
            $key = strtolower($symbol);
            $index_vals[$key] = $val;
        } else {
            $stocks_list[] = [
                "name" => isset($names_map[$symbol]) ? $names_map[$symbol] : $symbol,
                "symbol" => $symbol,
                "price" => $val,
                "chg" => $chg,
                "up" => $up
            ];
        }
    }
    
    echo json_encode([
        "stocks" => $stocks_list,
        "indexValues" => $index_vals
    ]);
    
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    http_response_code(500);
    echo json_encode(["error" => "Failed to fetch market rates: " . $e->getMessage()]);
}
