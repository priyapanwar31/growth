// src/mockApi.js
// Client-side SQLite/PHP Database Mock using localStorage

const DB_KEYS = {
  USERS: 'growth_mock_users',
  HOLDINGS: 'growth_mock_holdings',
  FUNDS: 'growth_mock_funds',
  OPTIONS: 'growth_mock_options',
  TRANSACTIONS: 'growth_mock_transactions',
  MARKET: 'growth_mock_market_prices',
  WATCHLISTS: 'growth_mock_watchlists',
  PREFERENCES: 'growth_mock_preferences',
  STRATEGIES: 'growth_mock_strategies'
};

const NAMES_MAP = {
  'RELIANCE': 'Reliance Industries',
  'TCS': 'Tata Consultancy Services',
  'HDFCBANK': 'HDFC Bank',
  'INFY': 'Infosys',
  'SBI': 'State Bank of India',
  'TATAMOTORS': 'Tata Motors',
};

const DEFAULT_PRICES = [
  { symbol: 'RELIANCE', price: 2847.50, chg: '1.24%', is_up: 1 },
  { symbol: 'TCS', price: 3521.80, chg: '0.88%', is_up: 1 },
  { symbol: 'HDFCBANK', price: 1634.30, chg: '-0.32%', is_up: 0 },
  { symbol: 'INFY', price: 1521.15, chg: '2.12%', is_up: 1 },
  { symbol: 'SBI', price: 742.60, chg: '1.45%', is_up: 1 },
  { symbol: 'TATAMOTORS', price: 978.40, chg: '-0.56%', is_up: 0 },
  { symbol: 'NIFTY', price: 24362.50, chg: '0.69%', is_up: 1 },
  { symbol: 'BANKNIFTY', price: 52184.00, chg: '1.02%', is_up: 1 },
  { symbol: 'SENSEX', price: 80148.88, chg: '-0.14%', is_up: 0 },
  { symbol: 'BTC', price: 5850000.00, chg: '1.45%', is_up: 1 },
  { symbol: 'ETH', price: 315000.00, chg: '-0.88%', is_up: 0 },
  { symbol: 'GOVT_BOND', price: 100.50, chg: '0.04%', is_up: 1 },
  { symbol: 'CORP_BOND', price: 148.20, chg: '0.12%', is_up: 1 }
];

// Helper database operations
function getTable(key, defaultVal = []) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultVal;
  } catch (e) {
    console.error("Mock DB Read Error:", e);
    return defaultVal;
  }
}

function saveTable(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error("Mock DB Write Error:", e);
  }
}

// Database Seeding Logic
function seedDatabase() {
  // 1. Seed Market Prices
  if (!localStorage.getItem(DB_KEYS.MARKET)) {
    const seededPrices = DEFAULT_PRICES.map(p => ({
      ...p,
      last_updated: Math.floor(Date.now() / 1000)
    }));
    saveTable(DB_KEYS.MARKET, seededPrices);
  }

  // 2. Seed Default User if no users exist
  if (!localStorage.getItem(DB_KEYS.USERS) || getTable(DB_KEYS.USERS).length === 0) {
    const defaultUsers = [
      {
        id: 1,
        name: 'Demo Investor',
        email: 'test@example.com',
        password_hash: 'password',
        wallet: 175873.0 // 500,000 - stock cost - mutual fund cost
      }
    ];
    saveTable(DB_KEYS.USERS, defaultUsers);

    // Seed User 1 preferences
    const defaultPrefs = [
      {
        user_id: 1,
        theme: 'dark',
        chart_type: 'candlestick',
        selected_indicators: JSON.stringify(["RSI", "SMA-20", "SMA-50", "Volatility"])
      }
    ];
    saveTable(DB_KEYS.PREFERENCES, defaultPrefs);

    // Seed User 1 holdings
    const defaultHoldings = [
      { id: 101, user_id: 1, symbol: 'RELIANCE', quantity: 50, avg_buy_price: 2800.00 },
      { id: 102, user_id: 1, symbol: 'TCS', quantity: 20, avg_buy_price: 3450.00 },
      { id: 103, user_id: 1, symbol: 'INFY', quantity: 30, avg_buy_price: 1500.00 }
    ];
    saveTable(DB_KEYS.HOLDINGS, defaultHoldings);

    // Seed User 1 mutual funds
    const defaultFunds = [
      {
        id: 201,
        user_id: 1,
        name: 'SBI Bluechip Fund',
        tag: 'EQUITY',
        type: 'LUMPSUM',
        amount: 50000.0,
        invested: 50000.0,
        current_value: 54200.0,
        sip_date: '10'
      },
      {
        id: 202,
        user_id: 1,
        name: 'HDFC Mid-Cap Opportunities Fund',
        tag: 'EQUITY',
        type: 'SIP',
        amount: 10000.0,
        invested: 20000.0,
        current_value: 21500.0,
        sip_date: '10'
      }
    ];
    saveTable(DB_KEYS.FUNDS, defaultFunds);

    // Seed User 1 watchlist
    const defaultWatchlist = [
      { id: 301, user_id: 1, symbol: 'RELIANCE' },
      { id: 302, user_id: 1, symbol: 'TCS' },
      { id: 303, user_id: 1, symbol: 'BANKNIFTY' }
    ];
    saveTable(DB_KEYS.WATCHLISTS, defaultWatchlist);

    // Seed User 1 transactions
    const defaultTransactions = [
      {
        id: 401,
        user_id: 1,
        category: 'STOCKS',
        type: 'BUY',
        description: 'Bought 30 shares of INFY (incl. 0.05% fee)',
        quantity: 30,
        rate: 1500.00,
        amount: 45022.50,
        wallet_after: 175873.00,
        timestamp: Date.now() - 3600000 * 3 // 3 hours ago
      },
      {
        id: 402,
        user_id: 1,
        category: 'FUNDS',
        type: 'SIP_START',
        description: 'Started SIP in HDFC Mid-Cap Opportunities Fund',
        quantity: 1,
        rate: 10000.00,
        amount: 10000.00,
        wallet_after: 220895.50,
        timestamp: Date.now() - 3600000 * 6 // 6 hours ago
      },
      {
        id: 403,
        user_id: 1,
        category: 'STOCKS',
        type: 'BUY',
        description: 'Bought 20 shares of TCS (incl. 0.05% fee)',
        quantity: 20,
        rate: 3450.00,
        amount: 69034.50,
        wallet_after: 230895.50,
        timestamp: Date.now() - 3600000 * 12 // 12 hours ago
      },
      {
        id: 404,
        user_id: 1,
        category: 'FUNDS',
        type: 'LUMPSUM',
        description: 'Lumpsum invest in SBI Bluechip Fund',
        quantity: 1,
        rate: 50000.00,
        amount: 50000.00,
        wallet_after: 299930.00,
        timestamp: Date.now() - 3600000 * 24 // 1 day ago
      },
      {
        id: 405,
        user_id: 1,
        category: 'STOCKS',
        type: 'BUY',
        description: 'Bought 50 shares of RELIANCE (incl. 0.05% fee)',
        quantity: 50,
        rate: 2800.00,
        amount: 140070.00,
        wallet_after: 349930.00,
        timestamp: Date.now() - 3600000 * 48 // 2 days ago
      },
      {
        id: 406,
        user_id: 1,
        category: 'SYSTEM',
        type: 'DEPOSIT',
        description: 'Initial simulator wallet capital credit',
        quantity: 1,
        rate: 500000.00,
        amount: 500000.00,
        wallet_after: 500000.00,
        timestamp: Date.now() - 3600000 * 72 // 3 days ago
      }
    ];
    saveTable(DB_KEYS.TRANSACTIONS, defaultTransactions);
  }
}

seedDatabase();

// Helper to authenticate user from headers
function getAuthenticatedUserId(headers) {
  const auth = headers['Authorization'] || headers['authorization'] || '';
  const match = auth.match(/Bearer\s+(\d+)/i);
  if (match) return parseInt(match[1]);

  const xUserId = headers['X-User-Id'] || headers['x-user-id'];
  if (xUserId) return parseInt(xUserId);

  return null;
}

// Build standard JSON Response
function makeJsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

// Intercept window.fetch
const originalFetch = window.fetch;
window.fetch = async function (url, options) {
  let urlStr = '';
  let method = 'GET';
  let headers = {};
  let bodyStr = '';

  // 1. Parse URL, options, method, headers and body
  if (url && typeof url === 'object' && url.url) {
    // url is a Request object
    urlStr = url.url;
    method = url.method || 'GET';
    if (url.headers) {
      url.headers.forEach((val, key) => {
        headers[key.toLowerCase()] = val;
      });
    }
    try {
      bodyStr = await url.clone().text();
    } catch (e) {}
  } else {
    urlStr = String(url || '');
    method = options?.method || 'GET';
    if (options?.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((val, key) => {
          headers[key.toLowerCase()] = val;
        });
      } else {
        Object.entries(options.headers).forEach(([key, val]) => {
          headers[key.toLowerCase()] = val;
        });
      }
    }
    bodyStr = options?.body || '';
  }

  // Check if it's an API call
  if (!urlStr.includes('/api/')) {
    return originalFetch.apply(this, arguments);
  }

  // Extract relative path and strip query params
  const apiIndex = urlStr.indexOf('/api/');
  const endpointPath = urlStr.substring(apiIndex + 5); // after '/api/'
  const endpoint = endpointPath.split('?')[0];

  try {
    let body = {};
    if (bodyStr) {
      if (typeof bodyStr === 'string') {
        try {
          body = JSON.parse(bodyStr);
        } catch (e) {
          try {
            body = Object.fromEntries(new URLSearchParams(bodyStr).entries());
          } catch (e2) {}
        }
      } else if (bodyStr instanceof URLSearchParams) {
        body = Object.fromEntries(bodyStr.entries());
      }
    }

    // 1. Auth Endpoint
    if (endpoint === 'auth.php') {
      if (method !== 'POST') return makeJsonResponse({ error: "Method not allowed" }, 405);
      
      const users = getTable(DB_KEYS.USERS);
      const action = body.action || '';

      if (action === 'signup') {
        const name = (body.name || '').trim();
        const email = (body.email || '').trim();
        const password = body.password || '';

        if (!name || !email || !password) {
          return makeJsonResponse({ error: "Please fill in all fields" }, 400);
        }

        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
          return makeJsonResponse({ error: "Email address already registered" }, 400);
        }

        const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
        const newUser = {
          id: newId,
          name,
          email,
          password_hash: password, // plaintext in mock
          wallet: 500000.0
        };

        users.push(newUser);
        saveTable(DB_KEYS.USERS, users);

        // Seed default preferences
        const preferences = getTable(DB_KEYS.PREFERENCES);
        preferences.push({
          user_id: newId,
          theme: 'dark',
          chart_type: 'candlestick',
          selected_indicators: JSON.stringify(["RSI", "SMA-20", "SMA-50", "Volatility"])
        });
        saveTable(DB_KEYS.PREFERENCES, preferences);

        // Seed initial transaction for new account
        const transactions = getTable(DB_KEYS.TRANSACTIONS);
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: newId,
          category: 'SYSTEM',
          type: 'DEPOSIT',
          description: 'Initial simulator wallet capital credit',
          quantity: 1,
          rate: 500000.00,
          amount: 500000.00,
          wallet_after: 500000.00,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);

        return makeJsonResponse({
          success: true,
          user: { id: newUser.id, name: newUser.name, email: newUser.email },
          token: String(newUser.id)
        });

      } else if (action === 'login') {
        const email = (body.email || '').trim();
        const password = body.password || '';

        if (!email || !password) {
          return makeJsonResponse({ error: "Please fill in all fields" }, 400);
        }

        const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password_hash === password);
        if (!user) {
          return makeJsonResponse({ error: "Invalid email address or password" }, 400);
        }

        return makeJsonResponse({
          success: true,
          user: { id: user.id, name: user.name, email: user.email },
          token: String(user.id)
        });
      }

      return makeJsonResponse({ error: "Invalid action specified" }, 400);
    }

    // Auth validation for other endpoints
    const userId = getAuthenticatedUserId(headers);
    if (!userId) {
      return makeJsonResponse({ error: "Unauthorized access. User ID missing or invalid." }, 401);
    }

    // 2. Portfolio Endpoint
    if (endpoint === 'portfolio.php') {
      const users = getTable(DB_KEYS.USERS);
      const user = users.find(u => u.id === userId);
      if (!user) return makeJsonResponse({ error: "User not found" }, 404);

      const holdings = getTable(DB_KEYS.HOLDINGS)
        .filter(h => h.user_id === userId)
        .map(h => ({ symbol: h.symbol, quantity: parseInt(h.quantity), avgBuyPrice: parseFloat(h.avg_buy_price) }));

      const funds = getTable(DB_KEYS.FUNDS)
        .filter(f => f.user_id === userId)
        .map(f => ({
          name: f.name,
          tag: f.tag,
          type: f.type,
          amount: parseFloat(f.amount),
          invested: parseFloat(f.invested),
          currentValue: parseFloat(f.current_value),
          sipDate: f.sip_date
        }));

      const optionsPositions = getTable(DB_KEYS.OPTIONS)
        .filter(o => o.user_id === userId)
        .map(o => ({
          id: o.id,
          description: o.description,
          quantity: parseInt(o.quantity),
          avgPremium: parseFloat(o.avg_premium),
          margin: parseFloat(o.margin),
          index: o.idx_name
        }));

      const transactions = getTable(DB_KEYS.TRANSACTIONS)
        .filter(t => t.user_id === userId)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 30)
        .map(t => ({
          id: t.id,
          category: t.category,
          type: t.type,
          description: t.description,
          quantity: parseInt(t.quantity),
          rate: parseFloat(t.rate),
          amount: parseFloat(t.amount),
          walletAfter: parseFloat(t.wallet_after),
          timestamp: parseInt(t.timestamp)
        }));

      return makeJsonResponse({
        success: true,
        wallet: parseFloat(user.wallet),
        holdings,
        funds,
        optionsPositions,
        transactions
      });
    }

    // 3. Watchlist Endpoint
    if (endpoint === 'watchlist.php') {
      const watchlists = getTable(DB_KEYS.WATCHLISTS);

      if (method === 'GET') {
        const userWatchlist = watchlists.filter(w => w.user_id === userId).map(w => w.symbol);
        return makeJsonResponse({ success: true, watchlist: userWatchlist });
      }

      if (method === 'POST') {
        const action = body.action || '';
        const symbol = (body.symbol || '').trim();

        if (action === 'ADD') {
          if (!watchlists.some(w => w.user_id === userId && w.symbol === symbol)) {
            watchlists.push({ id: Date.now() + Math.random(), user_id: userId, symbol });
            saveTable(DB_KEYS.WATCHLISTS, watchlists);
          }
        } else if (action === 'REMOVE') {
          const filtered = watchlists.filter(w => !(w.user_id === userId && w.symbol === symbol));
          saveTable(DB_KEYS.WATCHLISTS, filtered);
        }

        return makeJsonResponse({ success: true });
      }

      return makeJsonResponse({ error: "Method not allowed" }, 405);
    }

    // 4. Preferences Endpoint
    if (endpoint === 'preferences.php') {
      const preferences = getTable(DB_KEYS.PREFERENCES);

      if (method === 'GET') {
        let pref = preferences.find(p => p.user_id === userId);
        if (!pref) {
          pref = {
            user_id: userId,
            theme: 'dark',
            chart_type: 'candlestick',
            selected_indicators: JSON.stringify(["RSI", "SMA-20", "SMA-50", "Volatility"])
          };
          preferences.push(pref);
          saveTable(DB_KEYS.PREFERENCES, preferences);
        }

        return makeJsonResponse({
          success: true,
          preferences: {
            theme: pref.theme,
            chartType: pref.chart_type,
            selectedIndicators: JSON.parse(pref.selected_indicators)
          }
        });
      }

      if (method === 'POST') {
        const theme = body.theme || 'dark';
        const chartType = body.chartType || 'candlestick';
        const indicators = body.selectedIndicators || [];

        const index = preferences.findIndex(p => p.user_id === userId);
        const updatedPref = {
          user_id: userId,
          theme,
          chart_type: chartType,
          selected_indicators: JSON.stringify(indicators)
        };

        if (index > -1) {
          preferences[index] = updatedPref;
        } else {
          preferences.push(updatedPref);
        }
        saveTable(DB_KEYS.PREFERENCES, preferences);

        return makeJsonResponse({ success: true, message: "Preferences updated successfully" });
      }

      return makeJsonResponse({ error: "Method not allowed" }, 405);
    }

    // 5. Strategy Endpoint
    if (endpoint === 'strategy.php') {
      const strategies = getTable(DB_KEYS.STRATEGIES);

      if (method === 'GET') {
        const userStrats = strategies
          .filter(s => s.user_id === userId)
          .map(s => ({
            id: s.id,
            name: s.name,
            ruleTrigger: s.rule_trigger,
            ruleCondition: s.rule_condition,
            ruleValue: s.rule_value,
            ruleAction: s.rule_action,
            isActive: s.is_active === 1
          }));

        return makeJsonResponse({ success: true, strategies: userStrats });
      }

      if (method === 'POST') {
        const action = body.action || '';

        if (action === 'CREATE') {
          const { name, ruleTrigger, ruleCondition, ruleValue, ruleAction } = body;
          if (!name || !ruleTrigger || !ruleCondition || !ruleValue || !ruleAction) {
            return makeJsonResponse({ error: "Missing strategy configuration parameters" }, 400);
          }

          strategies.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            user_id: userId,
            name,
            rule_trigger: ruleTrigger,
            rule_condition: ruleCondition,
            rule_value: ruleValue,
            rule_action: ruleAction,
            is_active: 1
          });
          saveTable(DB_KEYS.STRATEGIES, strategies);
          return makeJsonResponse({ success: true, message: "Strategy created successfully" });

        } else if (action === 'TOGGLE') {
          const stratId = parseInt(body.id);
          const isActive = body.isActive ? 1 : 0;

          const strat = strategies.find(s => s.id === stratId && s.user_id === userId);
          if (strat) {
            strat.is_active = isActive;
            saveTable(DB_KEYS.STRATEGIES, strategies);
          }
          return makeJsonResponse({ success: true, message: "Strategy status updated" });

        } else if (action === 'DELETE') {
          const stratId = parseInt(body.id);
          const filtered = strategies.filter(s => !(s.id === stratId && s.user_id === userId));
          saveTable(DB_KEYS.STRATEGIES, filtered);
          return makeJsonResponse({ success: true, message: "Strategy deleted" });
        }

        return makeJsonResponse({ error: "Invalid action specified" }, 400);
      }

      return makeJsonResponse({ error: "Method not allowed" }, 405);
    }

    // 6. Market Endpoint
    if (endpoint === 'market.php') {
      if (method !== 'GET') return makeJsonResponse({ error: "Method not allowed" }, 405);

      const prices = getTable(DB_KEYS.MARKET);
      const now = Math.floor(Date.now() / 1000);
      let needsUpdate = false;

      if (prices.length > 0) {
        const timeElapsed = now - parseInt(prices[0].last_updated);
        if (timeElapsed >= 3) {
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        prices.forEach(p => {
          const oldPrice = parseFloat(p.price);
          const isIndex = ['NIFTY', 'BANKNIFTY', 'SENSEX'].includes(p.symbol);
          const maxDelta = isIndex ? 0.003 : 0.008;
          const delta = (Math.random() - 0.48) * maxDelta;
          const newPrice = Math.max(10.0, oldPrice * (1.0 + delta));
          
          let chgVal = delta * 100;
          let chgStr = chgVal.toFixed(2) + '%';
          if (chgVal >= 0) chgStr = '+' + chgStr;

          p.price = parseFloat(newPrice.toFixed(2));
          p.chg = chgStr;
          p.is_up = delta >= 0 ? 1 : 0;
          p.last_updated = now;
        });

        saveTable(DB_KEYS.MARKET, prices);
      }

      const indexVals = {};
      const stocksList = [];

      prices.forEach(p => {
        const symbol = p.symbol;
        const val = parseFloat(p.price);
        const chg = p.chg;
        const up = parseInt(p.is_up) === 1;

        if (['NIFTY', 'BANKNIFTY', 'SENSEX'].includes(symbol)) {
          indexVals[symbol.toLowerCase()] = val;
        } else {
          stocksList.push({
            name: NAMES_MAP[symbol] || symbol,
            symbol,
            price: val,
            chg,
            up
          });
        }
      });

      return makeJsonResponse({
        stocks: stocksList,
        indexValues: indexVals
      });
    }

    // 7. Trade Stock Endpoint
    if (endpoint === 'trade_stock.php') {
      if (method !== 'POST') return makeJsonResponse({ error: "Method not allowed" }, 405);

      const action = body.action || '';
      const symbol = (body.symbol || '').trim();
      const qty = parseInt(body.quantity) || 0;
      const rate = parseFloat(body.rate) || 0.0;

      if (!symbol || qty <= 0 || rate <= 0 || !['BUY', 'SELL'].includes(action)) {
        return makeJsonResponse({ error: "Invalid trade parameters provided" }, 400);
      }

      const users = getTable(DB_KEYS.USERS);
      const user = users.find(u => u.id === userId);
      if (!user) return makeJsonResponse({ error: "User not found" }, 404);

      let wallet = parseFloat(user.wallet);
      const totalAmount = qty * rate;
      const brokerage = totalAmount * 0.0005;
      const totalCost = totalAmount + brokerage;

      const holdings = getTable(DB_KEYS.HOLDINGS);
      const transactions = getTable(DB_KEYS.TRANSACTIONS);

      if (action === 'BUY') {
        if (totalCost > wallet) {
          return makeJsonResponse({ error: "Insufficient wallet balance (including 0.05% brokerage fee) to execute purchase." }, 400);
        }

        wallet -= totalCost;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        const existing = holdings.find(h => h.user_id === userId && h.symbol === symbol);
        if (existing) {
          const newQty = parseInt(existing.quantity) + qty;
          const newAvg = (parseInt(existing.quantity) * parseFloat(existing.avg_buy_price) + totalAmount) / newQty;
          existing.quantity = newQty;
          existing.avg_buy_price = parseFloat(newAvg.toFixed(2));
        } else {
          holdings.push({
            id: Date.now() + Math.random(),
            user_id: userId,
            symbol,
            quantity: qty,
            avg_buy_price: rate
          });
        }
        saveTable(DB_KEYS.HOLDINGS, holdings);

        const desc = `Bought ${qty} shares of ${symbol} (incl. 0.05% fee)`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'STOCKS',
          type: 'BUY',
          description: desc,
          quantity: qty,
          rate,
          amount: totalCost,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);

      } else { // SELL
        const existing = holdings.find(h => h.user_id === userId && h.symbol === symbol);
        const ownedQty = existing ? parseInt(existing.quantity) : 0;

        if (qty > ownedQty) {
          return makeJsonResponse({ error: `Insufficient shares owned. You only own ${ownedQty} shares of ${symbol}` }, 400);
        }

        const netCredit = totalAmount - brokerage;
        wallet += netCredit;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        if (qty === ownedQty) {
          const filtered = holdings.filter(h => h.id !== existing.id);
          saveTable(DB_KEYS.HOLDINGS, filtered);
        } else {
          existing.quantity = ownedQty - qty;
          saveTable(DB_KEYS.HOLDINGS, holdings);
        }

        const desc = `Sold ${qty} shares of ${symbol} (after 0.05% fee)`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'STOCKS',
          type: 'SELL',
          description: desc,
          quantity: qty,
          rate,
          amount: netCredit,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);
      }

      return makeJsonResponse({ success: true, wallet });
    }

    // 8. Trade Fund Endpoint
    if (endpoint === 'trade_fund.php') {
      if (method !== 'POST') return makeJsonResponse({ error: "Method not allowed" }, 405);

      const action = body.action || '';
      const name = (body.name || '').trim();
      const tag = (body.tag || '').trim();
      const type = (body.type || '').trim();
      const amount = parseFloat(body.amount) || 0.0;
      const sipDate = body.sipDate || '10';

      const users = getTable(DB_KEYS.USERS);
      const user = users.find(u => u.id === userId);
      if (!user) return makeJsonResponse({ error: "User not found" }, 404);

      let wallet = parseFloat(user.wallet);
      const funds = getTable(DB_KEYS.FUNDS);
      const transactions = getTable(DB_KEYS.TRANSACTIONS);

      if (action === 'INVEST') {
        if (!name || amount <= 0 || !['SIP', 'LUMPSUM'].includes(type)) {
          return makeJsonResponse({ error: "Invalid investment parameters provided" }, 400);
        }

        if (amount > wallet) {
          return makeJsonResponse({ error: "Insufficient wallet balance to start investment." }, 400);
        }

        wallet -= amount;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        const existing = funds.find(f => f.user_id === userId && f.name === name);
        if (existing) {
          existing.invested = parseFloat(existing.invested) + amount;
          existing.current_value = parseFloat(existing.current_value) + amount;
          existing.type = type;
          existing.amount = amount;
        } else {
          funds.push({
            id: Date.now() + Math.random(),
            user_id: userId,
            name,
            tag,
            type,
            amount,
            invested: amount,
            current_value: amount,
            sip_date: sipDate
          });
        }
        saveTable(DB_KEYS.FUNDS, funds);

        const desc = `${type === 'SIP' ? 'Started SIP in' : 'Lumpsum invest in'} ${name}`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'FUNDS',
          type: type === 'SIP' ? 'SIP_START' : 'LUMPSUM',
          description: desc,
          quantity: 1,
          rate: amount,
          amount,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);

      } else if (action === 'REDEEM') {
        if (!name) return makeJsonResponse({ error: "Invalid redemption parameters provided" }, 400);

        const existing = funds.find(f => f.user_id === userId && f.name === name);
        if (!existing) {
          return makeJsonResponse({ error: "No active investment found in this fund to redeem." }, 400);
        }

        const payout = parseFloat(existing.current_value);
        wallet += payout;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        const filtered = funds.filter(f => f.id !== existing.id);
        saveTable(DB_KEYS.FUNDS, filtered);

        const desc = `Redeemed all units in ${name}`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'FUNDS',
          type: 'REDEEM',
          description: desc,
          quantity: 1,
          rate: payout,
          amount: payout,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);
      } else {
        return makeJsonResponse({ error: "Invalid action specified" }, 400);
      }

      return makeJsonResponse({ success: true, wallet });
    }

    // 9. Simulate Month Endpoint
    if (endpoint === 'simulate_month.php') {
      if (method !== 'POST') return makeJsonResponse({ error: "Method not allowed" }, 405);

      const users = getTable(DB_KEYS.USERS);
      const user = users.find(u => u.id === userId);
      if (!user) return makeJsonResponse({ error: "User not found" }, 404);

      let wallet = parseFloat(user.wallet);
      const funds = getTable(DB_KEYS.FUNDS).filter(f => f.user_id === userId);
      const sips = funds.filter(f => f.type === 'SIP');

      let totalSipDeduction = 0;
      sips.forEach(s => {
        totalSipDeduction += parseFloat(s.amount);
      });

      if (totalSipDeduction > wallet) {
        return makeJsonResponse({ error: `Insufficient cash balance in wallet to process monthly SIP deductions of ${totalSipDeduction}` }, 400);
      }

      wallet -= totalSipDeduction;
      user.wallet = wallet;
      saveTable(DB_KEYS.USERS, users);

      const allFunds = getTable(DB_KEYS.FUNDS);
      const transactions = getTable(DB_KEYS.TRANSACTIONS);

      let currentWalletTracker = wallet + totalSipDeduction;

      allFunds.forEach((fund, idx) => {
        if (fund.user_id === userId) {
          const isSip = fund.type === 'SIP';
          const payment = isSip ? parseFloat(fund.amount) : 0.0;
          const growth = 1.0 + (Math.random() * 0.026 + 0.012);

          const newInvested = parseFloat(fund.invested) + payment;
          const newCurrent = Math.round((parseFloat(fund.current_value) + payment) * growth);

          fund.invested = newInvested;
          fund.current_value = newCurrent;

          if (isSip) {
            currentWalletTracker -= payment;
            const desc = `Monthly SIP deduction for ${fund.name}`;
            transactions.push({
              id: Date.now() + Math.random() + idx,
              user_id: userId,
              category: 'FUNDS',
              type: 'SIP_AUTO',
              description: desc,
              quantity: 1,
              rate: payment,
              amount: payment,
              wallet_after: currentWalletTracker,
              timestamp: Date.now() + idx
            });
          }
        }
      });

      saveTable(DB_KEYS.FUNDS, allFunds);
      saveTable(DB_KEYS.TRANSACTIONS, transactions);

      return makeJsonResponse({ success: true, wallet });
    }

    // 10. Trade Option Endpoint
    if (endpoint === 'trade_option.php') {
      if (method !== 'POST') return makeJsonResponse({ error: "Method not allowed" }, 405);

      const action = body.action || '';
      const description = (body.description || '').trim();
      const qty = parseInt(body.quantity) || 0;
      const premium = parseFloat(body.premium) || 0.0;
      const idxName = body.index || 'NIFTY';
      const posId = body.posId;

      const users = getTable(DB_KEYS.USERS);
      const user = users.find(u => u.id === userId);
      if (!user) return makeJsonResponse({ error: "User not found" }, 404);

      let wallet = parseFloat(user.wallet);
      const optionsPositions = getTable(DB_KEYS.OPTIONS);
      const transactions = getTable(DB_KEYS.TRANSACTIONS);

      if (action === 'BUY') {
        if (!description || qty <= 0 || premium <= 0) {
          return makeJsonResponse({ error: "Invalid option trade parameters" }, 400);
        }

        const cost = qty * premium;
        if (cost > wallet) {
          return makeJsonResponse({ error: "Insufficient buying power to purchase this options contract." }, 400);
        }

        wallet -= cost;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        const existing = optionsPositions.find(o => o.user_id === userId && o.description === description);
        if (existing) {
          const newQty = parseInt(existing.quantity) + qty;
          const newMargin = parseFloat(existing.margin) + cost;
          const newAvg = newMargin / newQty;

          existing.quantity = newQty;
          existing.avg_premium = parseFloat(newAvg.toFixed(2));
          existing.margin = newMargin;
        } else {
          optionsPositions.push({
            id: Date.now() + Math.random(),
            user_id: userId,
            description,
            quantity: qty,
            avg_premium: premium,
            margin: cost,
            idx_name: idxName
          });
        }
        saveTable(DB_KEYS.OPTIONS, optionsPositions);

        const txDesc = `Bought long option: ${description}`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'OPTIONS',
          type: 'OPTION_BUY',
          description: txDesc,
          quantity: qty,
          rate: premium,
          amount: cost,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);

      } else if (action === 'SQUAREOFF') {
        if (!posId || qty <= 0 || premium <= 0) {
          return makeJsonResponse({ error: "Invalid squareoff parameters" }, 400);
        }

        const posIndex = optionsPositions.findIndex(o => o.user_id === userId && o.id === parseFloat(posId));
        if (posIndex === -1) {
          return makeJsonResponse({ error: "Active position not found" }, 404);
        }

        const pos = optionsPositions[posIndex];
        const payout = qty * premium;
        wallet += payout;
        user.wallet = wallet;
        saveTable(DB_KEYS.USERS, users);

        optionsPositions.splice(posIndex, 1);
        saveTable(DB_KEYS.OPTIONS, optionsPositions);

        const txDesc = `Squared off position: ${pos.description}`;
        transactions.push({
          id: Date.now() + Math.random(),
          user_id: userId,
          category: 'OPTIONS',
          type: 'OPTION_SQUARE_OFF',
          description: txDesc,
          quantity: qty,
          rate: premium,
          amount: payout,
          wallet_after: wallet,
          timestamp: Date.now()
        });
        saveTable(DB_KEYS.TRANSACTIONS, transactions);
      } else {
        return makeJsonResponse({ error: "Invalid action specified" }, 400);
      }

      return makeJsonResponse({ success: true, wallet });
    }

    // Unhandled API route
    return makeJsonResponse({ error: `Not found: ${endpoint}` }, 404);

  } catch (err) {
    console.error("Mock fetch intercept error:", err);
    return makeJsonResponse({ error: "Internal Server Error in Mock DB: " + err.message }, 500);
  }
};
console.log("🚀 Custom Client-Side SQLite/PHP Database Mock Loaded and Registered successfully!");
