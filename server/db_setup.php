<?php
// server/db_setup.php - Initialize SQLite database schema
$db_file = __DIR__ . '/database.db';

try {
    $db = new PDO("sqlite:" . $db_file);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "Initializing SQLite database at: " . $db_file . "\n";
    
    // Create Users Table
    $db->exec("CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        wallet REAL DEFAULT 500000.0
    )");
    echo " - 'users' table initialized\n";
    
    // Create Holdings Table
    $db->exec("CREATE TABLE IF NOT EXISTS holdings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        avg_buy_price REAL NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'holdings' table initialized\n";
    
    // Create Mutual Funds Table
    $db->exec("CREATE TABLE IF NOT EXISTS mutual_funds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        tag TEXT NOT NULL,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        invested REAL NOT NULL,
        current_value REAL NOT NULL,
        sip_date TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'mutual_funds' table initialized\n";
    
    // Create Options Positions Table
    $db->exec("CREATE TABLE IF NOT EXISTS options_positions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        description TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        avg_premium REAL NOT NULL,
        margin REAL NOT NULL,
        idx_name TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'options_positions' table initialized\n";
    
    // Create Transactions Table
    $db->exec("CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        category TEXT NOT NULL,
        type TEXT NOT NULL,
        description TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        rate REAL NOT NULL,
        amount REAL NOT NULL,
        wallet_after REAL NOT NULL,
        timestamp INTEGER NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'transactions' table initialized\n";
    
    // Create Market Prices Table
    $db->exec("CREATE TABLE IF NOT EXISTS market_prices (
        symbol TEXT PRIMARY KEY,
        price REAL NOT NULL,
        chg TEXT NOT NULL,
        is_up INTEGER NOT NULL,
        last_updated INTEGER NOT NULL
    )");
    echo " - 'market_prices' table initialized\n";

    // Create Watchlists Table
    $db->exec("CREATE TABLE IF NOT EXISTS watchlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'watchlists' table initialized\n";
    
    // Create User Preferences Table
    $db->exec("CREATE TABLE IF NOT EXISTS user_preferences (
        user_id INTEGER PRIMARY KEY,
        theme TEXT DEFAULT 'dark',
        chart_type TEXT DEFAULT 'candlestick',
        selected_indicators TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'user_preferences' table initialized\n";
    
    // Create Strategies Table
    $db->exec("CREATE TABLE IF NOT EXISTS strategies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        rule_trigger TEXT NOT NULL,
        rule_condition TEXT NOT NULL,
        rule_value TEXT NOT NULL,
        rule_action TEXT NOT NULL,
        is_active INTEGER DEFAULT 1,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )");
    echo " - 'strategies' table initialized\n";
    
    // Populate default prices
    $default_prices = [
        ['RELIANCE', 2847.50, '1.24%', 1],
        ['TCS', 3521.80, '0.88%', 1],
        ['HDFCBANK', 1634.30, '-0.32%', 0],
        ['INFY', 1521.15, '2.12%', 1],
        ['SBI', 742.60, '1.45%', 1],
        ['TATAMOTORS', 978.40, '-0.56%', 0],
        ['NIFTY', 24362.50, '0.69%', 1],
        ['BANKNIFTY', 52184.00, '1.02%', 1],
        ['SENSEX', 80148.88, '-0.14%', 0],
        ['BTC', 5850000.00, '1.45%', 1],
        ['ETH', 315000.00, '-0.88%', 0],
        ['GOVT_BOND', 100.50, '0.04%', 1],
        ['CORP_BOND', 148.20, '0.12%', 1]
    ];
    
    $stmt = $db->prepare("INSERT OR REPLACE INTO market_prices (symbol, price, chg, is_up, last_updated) VALUES (?, ?, ?, ?, ?)");
    foreach ($default_prices as $p) {
        $stmt->execute([$p[0], $p[1], $p[2], $p[3], time()]);
    }
    echo " - Populated default market prices\n";
    
    echo "Database setup completed successfully!\n";
} catch (PDOException $e) {
    echo "Error setting up database: " . $e->getMessage() . "\n";
}
