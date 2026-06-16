import { useState, useEffect, useRef } from "react";
import "./App.css";

// Components
import AuthModal from "./components/AuthModal";
import Dashboard from "./components/Dashboard";
import StockHub from "./components/StockHub";
import FundHub from "./components/FundHub";
import OptionsHub from "./components/OptionsHub";
import CalculatorHub from "./components/CalculatorHub";
import LedgerHub from "./components/LedgerHub";
import MultiAssetChart from "./components/MultiAssetChart";
import StrategyManager from "./components/StrategyManager";
import AnalyticsDashboard from "./components/AnalyticsDashboard";

// Technical Indicator Helper Calculations
const generateHistoricalTicks = (price, count = 50) => {
  const ticks = [];
  const base = price * 0.98;
  const randomSeed = Math.random();
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i * 0.3 + randomSeed) * 0.012 + (i / count) * 0.025;
    ticks.push(base * (1 + wave));
  }
  return ticks;
};

const calculateSMA = (prices, period) => {
  if (prices.length < period) return null;
  const slice = prices.slice(-period);
  const sum = slice.reduce((a, b) => a + b, 0);
  return sum / period;
};

const calculateRSI = (prices, period = 14) => {
  if (prices.length <= period) return null;
  let gains = 0;
  let losses = 0;
  for (let i = prices.length - period; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
};

const calculateVolatility = (prices, period = 20) => {
  if (prices.length < period) return null;
  const slice = prices.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  return (stdDev / mean) * 100;
};

export default function App() {
  // Authentication State
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("growth_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Active View Tab
  const [view, setView] = useState(() => {
    const savedUser = localStorage.getItem("growth_user");
    return savedUser ? "dashboard" : "landing";
  });

  // Wallet & Simulator States (filled from backend)
  const [wallet, setWallet] = useState(500000);
  const [holdings, setHoldings] = useState([]);
  const [funds, setFunds] = useState([]);
  const [optionsPositions, setOptionsPositions] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Advanced features states
  const [watchlist, setWatchlist] = useState([]);
  const [preferences, setPreferences] = useState({
    theme: "dark",
    chartType: "candlestick",
    selectedIndicators: ["RSI", "SMA-20", "SMA-50", "Volatility"]
  });
  const [strategies, setStrategies] = useState([]);
  const [botLogs, setBotLogs] = useState([]);
  const [botStats, setBotStats] = useState({ totalTrades: 0, wins: 0, totalProfit: 0 });
  const [calculatedMetrics, setCalculatedMetrics] = useState({});

  // Background computation refs
  const priceHistoryRef = useRef({});
  const strategyCooldownsRef = useRef({});
  const botOpenPositionsRef = useRef([]);

  // Live Market Prices state (filled from backend)
  const [stocks, setStocks] = useState([]);
  const [indexValues, setIndexValues] = useState({
    nifty: 24362.50,
    banknifty: 52184.00,
    sensex: 80148.88
  });

  // Sync user state to LocalStorage
  useEffect(() => {
    if (user) {
      localStorage.setItem("growth_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("growth_user");
      localStorage.removeItem("growth_token");
    }
  }, [user]);

  // Fetch portfolio data from PHP backend
  const fetchPortfolio = async () => {
    const token = localStorage.getItem("growth_token");
    if (!token) return;

    try {
      const res = await fetch("/api/portfolio.php", {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setWallet(data.wallet);
          setHoldings(data.holdings);
          setFunds(data.funds);
          setOptionsPositions(data.optionsPositions);
          setTransactions(data.transactions);
        }
      }
    } catch (err) {
      console.error("Failed to fetch portfolio:", err);
    }
  };

  const fetchWatchlist = async () => {
    const token = localStorage.getItem("growth_token");
    if (!token) return;
    try {
      const res = await fetch("/api/watchlist.php", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setWatchlist(data.watchlist || []);
        }
      }
    } catch (err) {
      console.error("Failed to fetch watchlist:", err);
    }
  };

  const handleToggleWatchlist = async (symbol) => {
    const token = localStorage.getItem("growth_token");
    const isAdded = watchlist.includes(symbol);
    const action = isAdded ? "REMOVE" : "ADD";
    try {
      const res = await fetch("/api/watchlist.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action, symbol })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setWatchlist(prev =>
          isAdded ? prev.filter(s => s !== symbol) : [...prev, symbol]
        );
      }
    } catch (err) {
      console.error("Failed to toggle watchlist:", err);
    }
  };

  const fetchPreferences = async () => {
    const token = localStorage.getItem("growth_token");
    if (!token) return;
    try {
      const res = await fetch("/api/preferences.php", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.preferences) {
          setPreferences(data.preferences);
        }
      }
    } catch (err) {
      console.error("Failed to fetch preferences:", err);
    }
  };

  const handleUpdatePreferences = async (newPref) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/preferences.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(newPref)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPreferences(newPref);
      }
    } catch (err) {
      console.error("Failed to update preferences:", err);
    }
  };

  const fetchStrategies = async () => {
    const token = localStorage.getItem("growth_token");
    if (!token) return;
    try {
      const res = await fetch("/api/strategy.php", {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setStrategies(data.strategies || []);
        }
      }
    } catch (err) {
      console.error("Failed to fetch strategies:", err);
    }
  };

  const handleCreateStrategy = async (strat) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/strategy.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "CREATE", ...strat })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchStrategies();
      } else {
        alert(data.error || "Failed to create strategy");
      }
    } catch (err) {
      console.error("Failed to create strategy:", err);
    }
  };

  const handleToggleStrategy = async (id, isActive) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/strategy.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "TOGGLE", id, isActive })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStrategies(prev =>
          prev.map(s => s.id === id ? { ...s, isActive } : s)
        );
      }
    } catch (err) {
      console.error("Failed to toggle strategy:", err);
    }
  };

  const handleDeleteStrategy = async (id) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/strategy.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "DELETE", id })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStrategies(prev => prev.filter(s => s.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete strategy:", err);
    }
  };

  // Fetch initial portfolio and advanced features on load
  useEffect(() => {
    if (user) {
      setTimeout(() => {
        fetchPortfolio();
        fetchWatchlist();
        fetchPreferences();
        fetchStrategies();
      }, 0);
    }
  }, [user]);

  // Market Simulator Polling (runs every 3 seconds)
  useEffect(() => {
    const fetchMarket = async () => {
      try {
        const res = await fetch("/api/market.php");
        if (res.ok) {
          const data = await res.json();
          setStocks(data.stocks);
          setIndexValues(data.indexValues);
        }
      } catch (err) {
        console.error("Failed to fetch market data:", err);
      }
    };

    fetchMarket(); // Initial load
    const interval = setInterval(fetchMarket, 3000);
    return () => clearInterval(interval);
  }, []);

  const executeBotTrade = async (strat, symbol, action, qty, price) => {
    const token = localStorage.getItem("growth_token");
    const timeStr = new Date().toLocaleTimeString();
    
    try {
      const res = await fetch("/api/trade_stock.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action, symbol, quantity: qty, rate: price })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
        
        const logEntry = {
          time: timeStr,
          name: strat.name,
          action,
          symbol,
          rate: price,
          status: "Success"
        };
        setBotLogs(prev => [...prev, logEntry]);
        updateBotStatsOnTrade(action, symbol, qty, price);
      } else {
        const logEntry = {
          time: timeStr,
          name: strat.name,
          action,
          symbol,
          rate: price,
          status: `Failed: ${data.error || "Execution error"}`
        };
        setBotLogs(prev => [...prev, logEntry]);
      }
    } catch (err) {
      console.error("Bot execution failed:", err);
      const logEntry = {
        time: timeStr,
        name: strat.name,
        action,
        symbol,
        rate: price,
        status: "Failed: Connection Error"
      };
      setBotLogs(prev => [...prev, logEntry]);
    }
  };

  const updateBotStatsOnTrade = (action, symbol, qty, price) => {
    const brokerageRate = 0.0005; // 0.05%
    if (action === "BUY") {
      botOpenPositionsRef.current.push({ symbol, qty, price });
    } else if (action === "SELL") {
      const posIndex = botOpenPositionsRef.current.findIndex(p => p.symbol === symbol);
      if (posIndex !== -1) {
        const buyPos = botOpenPositionsRef.current[posIndex];
        const cost = buyPos.price * qty;
        const revenue = price * qty;
        const totalFees = (cost + revenue) * brokerageRate;
        const netProfit = revenue - cost - totalFees;
        
        setBotStats(prev => ({
          totalTrades: prev.totalTrades + 1,
          wins: prev.wins + (netProfit > 0 ? 1 : 0),
          totalProfit: prev.totalProfit + netProfit
        }));
        
        if (buyPos.qty <= qty) {
          botOpenPositionsRef.current.splice(posIndex, 1);
        } else {
          botOpenPositionsRef.current[posIndex].qty -= qty;
        }
      } else {
        setBotStats(prev => ({
          ...prev,
          totalTrades: prev.totalTrades + 1,
          totalProfit: prev.totalProfit - (price * qty * brokerageRate)
        }));
      }
    }
  };

  // Evaluate technical indicators & strategy signals when stocks update
  useEffect(() => {
    if (stocks.length === 0) return;

    const isFirstLoad = Object.keys(priceHistoryRef.current).length === 0;

    stocks.forEach(s => {
      if (!priceHistoryRef.current[s.symbol]) {
        priceHistoryRef.current[s.symbol] = generateHistoricalTicks(s.price, 50);
      } else if (!isFirstLoad) {
        const arr = [...priceHistoryRef.current[s.symbol], s.price];
        if (arr.length > 60) arr.shift();
        priceHistoryRef.current[s.symbol] = arr;
      }
    });

    const newMetrics = {};
    stocks.forEach(s => {
      const history = priceHistoryRef.current[s.symbol] || [];
      newMetrics[s.symbol] = {
        sma20: calculateSMA(history, 20),
        sma50: calculateSMA(history, 50),
        rsi: calculateRSI(history, 14),
        volatility: calculateVolatility(history, 20)
      };
    });
    setCalculatedMetrics(newMetrics);

    // Evaluate active strategy rules
    const activeStrats = strategies.filter(strat => strat.isActive);
    activeStrats.forEach(strat => {
      const [symbol, trigger] = strat.ruleTrigger.split(":");
      const condition = strat.ruleCondition;
      const targetVal = parseFloat(strat.ruleValue);
      const [action, qtyStr] = strat.ruleAction.split(":");
      const qty = parseInt(qtyStr) || 10;

      const stock = stocks.find(s => s.symbol === symbol);
      if (!stock) return;

      let currentIndicatorVal = null;
      if (trigger === "PRICE") {
        currentIndicatorVal = stock.price;
      } else {
        const metrics = newMetrics[symbol];
        if (!metrics) return;
        if (trigger === "RSI_14") currentIndicatorVal = metrics.rsi;
        else if (trigger === "SMA_20") currentIndicatorVal = metrics.sma20;
        else if (trigger === "SMA_50") currentIndicatorVal = metrics.sma50;
        else if (trigger === "VOLATILITY") currentIndicatorVal = metrics.volatility;
      }

      if (currentIndicatorVal === null || currentIndicatorVal === undefined) return;

      let triggered = false;
      if (condition === "<" && currentIndicatorVal < targetVal) {
        triggered = true;
      } else if (condition === ">" && currentIndicatorVal > targetVal) {
        triggered = true;
      }

      if (triggered) {
        const now = Date.now();
        const lastTriggered = strategyCooldownsRef.current[strat.id] || 0;
        if (now - lastTriggered > 20000) {
          strategyCooldownsRef.current[strat.id] = now;
          executeBotTrade(strat, symbol, action, qty, stock.price);
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stocks, strategies]);

  // Handle Mock Operations
  const handleLogin = (userInfo, token) => {
    localStorage.setItem("growth_token", token);
    setUser(userInfo);
    setView("dashboard");
  };

  const handleLogout = () => {
    setUser(null);
    setView("landing");
    localStorage.clear();
    setWallet(500000);
    setHoldings([]);
    setFunds([]);
    setOptionsPositions([]);
    setTransactions([]);
  };

  // Stock trading callbacks (POST to PHP backend)
  const handleBuyStock = async (symbol, quantity, price) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_stock.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "BUY", symbol, quantity, rate: price })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to execute stock purchase");
      }
    } catch (err) {
      console.error("Trade error:", err);
      alert("Server connection failed. Could not place stock trade.");
    }
  };

  const handleSellStock = async (symbol, quantity, price) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_stock.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "SELL", symbol, quantity, rate: price })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to execute stock sale");
      }
    } catch (err) {
      console.error("Trade error:", err);
      alert("Server connection failed. Could not place stock trade.");
    }
  };

  // Mutual Fund callbacks (POST to PHP backend)
  const handleInvestFund = async (name, tag, investType, amount, sipDate) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_fund.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "INVEST", name, tag, type: investType, amount, sipDate })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to execute mutual fund investment");
      }
    } catch (err) {
      console.error("Fund trade error:", err);
      alert("Server connection failed. Could not record investment.");
    }
  };

  const handleRedeemFund = async (name) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_fund.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "REDEEM", name })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to redeem mutual fund units");
      }
    } catch (err) {
      console.error("Fund trade error:", err);
      alert("Server connection failed. Could not record redemption.");
    }
  };

  // Simulate Monthly SIP Payments & Compound Interest
  const handleSimulateMonth = async () => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/simulate_month.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
        alert("Simulated 1 month successfully! Processed active SIPs and applied market growth.");
      } else {
        alert(data.error || "Failed to execute monthly simulation");
      }
    } catch (err) {
      console.error("Simulation error:", err);
      alert("Server connection failed. Could not run monthly simulation.");
    }
  };

  // Options trading callbacks (POST to PHP backend)
  const handleBuyOption = async (description, quantity, premium, cost, index) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_option.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "BUY", description, quantity, premium, index })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to execute option trade");
      }
    } catch (err) {
      console.error("Option trade error:", err);
      alert("Server connection failed. Could not execute options trade.");
    }
  };

  const handleSellOption = async (posId, quantity, premium) => {
    const token = localStorage.getItem("growth_token");
    try {
      const res = await fetch("/api/trade_option.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ action: "SQUAREOFF", posId, quantity, premium })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        fetchPortfolio();
      } else {
        alert(data.error || "Failed to square off options position");
      }
    } catch (err) {
      console.error("Option trade error:", err);
      alert("Server connection failed. Could not execute options trade.");
    }
  };

  // Resolve current stock prices dynamically to holdings
  const holdingsWithLivePrice = holdings.map(h => {
    const live = stocks.find(s => s.symbol === h.symbol);
    return { ...h, currentPrice: live ? live.price : h.avgBuyPrice };
  });

  return (
    <div className="app-container">
      {/* MOBILE HEADER */}
      {user && (
        <div className="mobile-header">
          <div className="mobile-logo">Growth<span>.</span></div>
          <button className="mobile-menu-btn" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>
      )}

      {/* MOBILE SIDEBAR OVERLAY */}
      {user && isMobileMenuOpen && (
        <div className="mobile-sidebar-overlay" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      {/* SIDEBAR FOR LOGGED IN USERS */}
      {user && (
        <div className={`sidebar ${isMobileMenuOpen ? "open" : ""}`}>
          <div className="sidebar-logo">Growth<span>.</span></div>
          <div className="sidebar-menu">
            <div className={`sidebar-item ${view === "dashboard" ? "active" : ""}`} onClick={() => { setView("dashboard"); setIsMobileMenuOpen(false); }}>
              <span>📊</span> Overview
            </div>
            <div className={`sidebar-item ${view === "stocks" ? "active" : ""}`} onClick={() => { setView("stocks"); setIsMobileMenuOpen(false); }}>
              <span>📈</span> Stocks Terminal
            </div>
            <div className={`sidebar-item ${view === "multiasset" ? "active" : ""}`} onClick={() => { setView("multiasset"); setIsMobileMenuOpen(false); }}>
              <span>🔀</span> Correlation Chart
            </div>
            <div className={`sidebar-item ${view === "strategies" ? "active" : ""}`} onClick={() => { setView("strategies"); setIsMobileMenuOpen(false); }}>
              <span>🤖</span> Strategy Bot
            </div>
            <div className={`sidebar-item ${view === "analytics" ? "active" : ""}`} onClick={() => { setView("analytics"); setIsMobileMenuOpen(false); }}>
              <span>🔬</span> Analytics Panel
            </div>
            <div className={`sidebar-item ${view === "funds" ? "active" : ""}`} onClick={() => { setView("funds"); setIsMobileMenuOpen(false); }}>
              <span>💼</span> Mutual Funds
            </div>
            <div className={`sidebar-item ${view === "fno" ? "active" : ""}`} onClick={() => { setView("fno"); setIsMobileMenuOpen(false); }}>
              <span>⚡</span> Option Chain (F&O)
            </div>
            <div className={`sidebar-item ${view === "calculators" ? "active" : ""}`} onClick={() => { setView("calculators"); setIsMobileMenuOpen(false); }}>
              <span>🧮</span> Calculators
            </div>
            <div className={`sidebar-item ${view === "ledger" ? "active" : ""}`} onClick={() => { setView("ledger"); setIsMobileMenuOpen(false); }}>
              <span>📋</span> Transactions Log
            </div>
          </div>

          <div className="sidebar-footer">
            {funds.some(f => f.type === "SIP") && (
              <button
                className="btn-primary"
                onClick={() => { handleSimulateMonth(); setIsMobileMenuOpen(false); }}
                style={{ fontSize: 11, padding: "8px 0", marginBottom: 12, background: "#0a5c47", width: "100%" }}
                title="Deduct SIPs and apply 1-month market growth on funds"
              >
                ⏩ Simulate 1 Month
              </button>
            )}
            <div className="user-info-box">
              <div className="user-avatar">{user.name.slice(0, 2).toUpperCase()}</div>
              <div className="user-details">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
            </div>
            <button className="btn-logout" onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}>Reset & Log Out</button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT ROUTER */}
      <div className={`main-content ${!user ? "landing-layout" : ""}`}>
        {view === "landing" && (
          <div className="landing-container">
            {/* Header / Nav */}
            <nav className="growth-nav">
              <div className="nav-logo">Growth<span>.</span></div>
              <div className="nav-links">
                <a href="#stocks-sec" className="nav-link">Stocks</a>
                <a href="#funds-sec" className="nav-link">Mutual Funds</a>
                <a href="#fno-sec" className="nav-link">F&O</a>
              </div>
              <div className="nav-actions">
                <button className="btn-ghost" onClick={() => { setAuthModalMode("login"); setIsAuthModalOpen(true); }}>Login</button>
                <button className="btn-primary" onClick={() => { setAuthModalMode("signup"); setIsAuthModalOpen(true); }}>Open Free Account</button>
              </div>
            </nav>

            {/* HERO */}
            <section className="hero" style={{ padding: "80px 48px", display: "flex", gap: 40, alignItems: "center", justifyContent: "space-between", background: "linear-gradient(135deg, #f0fdf8 0%, #e8f9f3 50%, #fff 100%)" }}>
              <div style={{ maxWidth: 600 }}>
                <div style={{ display: "inline-flex", background: "#fff", border: "1px solid #c2f0df", borderRadius: 20, padding: "6px 14px", fontSize: 12, color: "#00a378", fontWeight: "700", marginBottom: 20 }}>
                  🌟 SQLite + PHP Trading Simulator
                </div>
                <h1 style={{ fontFamily: "'Clash Display', sans-serif", fontSize: 56, fontWeight: 700, color: "#0a1628", lineHeight: 1.1, marginBottom: 20 }}>
                  Grow your wealth, <br />
                  <span style={{ color: "#00b386" }}>risk-free.</span>
                </h1>
                <p style={{ color: "#546474", fontSize: 16, lineHeight: 1.6, marginBottom: 32 }}>
                  Experience real-time stock trading, direct mutual fund portfolios, SIP planning, and high-speed options chain simulation with zero risk. Powered by a persistent SQLite backend.
                </p>
                <div style={{ display: "flex", gap: 16 }}>
                  <button className="btn-primary" style={{ padding: "14px 28px", fontSize: 15 }} onClick={() => { setAuthModalMode("login"); setIsAuthModalOpen(true); }}>
                    Access Simulator Dashboard
                  </button>
                  <button className="btn-ghost" style={{ padding: "14px 28px", fontSize: 15 }} onClick={() => { setView("calculators"); setUser({ name: "GUEST", email: "guest@growth.com" }); }}>
                    Use Planners
                  </button>
                </div>
              </div>
              <div>
                <svg width="400" height="320" viewBox="0 0 200 160">
                  <rect x="20" y="20" width="160" height="120" rx="10" fill="#0d1b2e" />
                  <rect x="30" y="35" width="140" height="36" rx="6" fill="#1a2e44" />
                  <text x="40" y="50" fill="#fff" fontSize="8" fontWeight="bold">TOTAL PORTFOLIO</text>
                  <text x="40" y="62" fill="#00e09a" fontSize="11" fontWeight="bold">₹5,00,000.00</text>
                  <line x1="30" y1="88" x2="170" y2="88" stroke="#1e2d42" strokeWidth="0.5" />
                  <path d="M 35 125 L 60 110 L 85 118 L 110 100 L 135 108 L 165 80" fill="none" stroke="#00b386" strokeWidth="2" />
                  <circle cx="165" cy="80" r="3" fill="#00b386" />
                </svg>
              </div>
            </section>

            {/* QUICK OVERVIEW / FEATURES */}
            <section id="stocks-sec" style={{ padding: "72px 48px", background: "#fff" }}>
              <h2 style={{ fontFamily: "'Clash Display', sans-serif", fontSize: 32, textAlign: "center", color: "#0a1628", marginBottom: 48 }}>
                Everything you need to master investing
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
                <div className="card">
                  <span style={{ fontSize: 36 }}>📈</span>
                  <h3 style={{ margin: "16px 0 8px" }}>Stocks Simulator</h3>
                  <p style={{ color: "#5a7285", fontSize: 13, lineHeight: 1.6 }}>
                    Real-time market tickers. Buy and sell top Indian bluechip companies under simulated conditions.
                  </p>
                </div>
                <div className="card" id="funds-sec">
                  <span style={{ fontSize: 36 }}>💼</span>
                  <h3 style={{ margin: "16px 0 8px" }}>Mutual Funds &amp; SIP</h3>
                  <p style={{ color: "#5a7285", fontSize: 13, lineHeight: 1.6 }}>
                    Build long-term direct mutual fund portfolios. Set up monthly SIP routines and watch compound growth.
                  </p>
                </div>
                <div className="card" id="fno-sec">
                  <span style={{ fontSize: 36 }}>⚡</span>
                  <h3 style={{ margin: "16px 0 8px" }}>Option Chains (F&amp;O)</h3>
                  <p style={{ color: "#5a7285", fontSize: 13, lineHeight: 1.6 }}>
                    Simulate option trading on Nifty and Bank Nifty strike chains. Experience call/put derivatives pricing.
                  </p>
                </div>
              </div>
            </section>

            {/* TRUST & TESTIMONIALS */}
            <section style={{ padding: "72px 48px", background: "#f8fffe" }}>
              <div style={{ textAlign: "center", maxWidth: 700, margin: "0 auto 48px" }}>
                <h2 style={{ fontFamily: "'Clash Display', sans-serif", fontSize: 32, color: "#0a1628", marginBottom: 12 }}>
                  Trusted by crores of learners
                </h2>
                <p style={{ color: "#5a7285" }}>Perfect your financial strategies with our sandboxed sandbox platform.</p>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
                <div className="card">
                  <span style={{ color: "#f5a623" }}>★★★★★</span>
                  <p style={{ margin: "14px 0", fontStyle: "italic", fontSize: 13, lineHeight: 1.6, color: "#444" }}>
                    "This virtual broker helped me understand options and option chain strike pricing without losing my hard earned money!"
                  </p>
                  <strong>Rahul Gupta</strong>
                </div>
                <div className="card">
                  <span style={{ color: "#f5a623" }}>★★★★★</span>
                  <p style={{ margin: "14px 0", fontStyle: "italic", fontSize: 13, lineHeight: 1.6, color: "#444" }}>
                    "The SIP pass-time tool is brilliant! Running the simulator to see how recurring deductions grow over months is visual compounding."
                  </p>
                  <strong>Anoop Singh</strong>
                </div>
                <div className="card">
                  <span style={{ color: "#f5a623" }}>★★★★★</span>
                  <p style={{ margin: "14px 0", fontStyle: "italic", fontSize: 13, lineHeight: 1.6, color: "#444" }}>
                    "Calculators, ledger log audits, and live chart flows make it extremely workable and clean. Love the Jakarta font look."
                  </p>
                  <strong>Priya Mehta</strong>
                </div>
              </div>
            </section>

            {/* FOOTER */}
            <footer style={{ background: "#060e18", color: "#5a7285", padding: "48px 48px 24px", borderTop: "1px solid #102138" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: "'Clash Display', sans-serif", fontSize: 22, fontWeight: 700, color: "#00b386" }}>Growth.</span>
                <span style={{ fontSize: 12 }}>© 2026 Growth Simulator. All rights reserved.</span>
              </div>
            </footer>
          </div>
        )}

        {/* LOGGED IN VIEWS */}
        {user && view === "dashboard" && (
          <Dashboard
            userName={user.name}
            wallet={wallet}
            holdings={holdingsWithLivePrice}
            funds={funds}
            optionsPositions={optionsPositions}
            onNavigate={(v) => setView(v)}
          />
        )}

        {user && view === "stocks" && (
          <StockHub
            stocks={stocks}
            holdings={holdingsWithLivePrice}
            wallet={wallet}
            onBuyStock={handleBuyStock}
            onSellStock={handleSellStock}
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
          />
        )}

        {user && view === "multiasset" && (
          <MultiAssetChart
            stocks={stocks}
            indexValues={indexValues}
          />
        )}

        {user && view === "strategies" && (
          <StrategyManager
            stocks={stocks}
            wallet={wallet}
            strategies={strategies}
            botLogs={botLogs}
            botStats={botStats}
            onCreateStrategy={handleCreateStrategy}
            onToggleStrategy={handleToggleStrategy}
            onDeleteStrategy={handleDeleteStrategy}
            onClearLogs={() => setBotLogs([])}
          />
        )}

        {user && view === "analytics" && (
          <AnalyticsDashboard
            stocks={stocks}
            calculatedMetrics={calculatedMetrics}
            preferences={preferences}
            onUpdatePreferences={handleUpdatePreferences}
          />
        )}

        {user && view === "funds" && (
          <FundHub
            funds={funds}
            wallet={wallet}
            onInvestFund={handleInvestFund}
            onRedeemFund={handleRedeemFund}
          />
        )}

        {user && view === "fno" && (
          <OptionsHub
            indexValues={indexValues}
            optionsPositions={optionsPositions}
            wallet={wallet}
            onBuyOption={handleBuyOption}
            onSellOption={handleSellOption}
          />
        )}

        {user && view === "calculators" && (
          <CalculatorHub />
        )}

        {user && view === "ledger" && (
          <LedgerHub transactions={transactions} />
        )}
      </div>

      {/* AUTH MODAL DIALOG */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLogin={handleLogin}
        initialMode={authModalMode}
      />
    </div>
  );
}
