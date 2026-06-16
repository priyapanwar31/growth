import { useState } from "react";
import CandlestickChart from "./CandlestickChart";

export default function StockHub({
  stocks,
  holdings,
  wallet,
  onBuyStock,
  onSellStock,
  watchlist = [],
  onToggleWatchlist,
  preferences = { chartType: "candlestick" },
  onUpdatePreferences
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterWatchlist, setFilterWatchlist] = useState(false);
  const [selectedStock, setSelectedStock] = useState(null);
  const [tradeType, setTradeType] = useState("BUY"); // BUY or SELL
  const [quantity, setQuantity] = useState(1);
  const [chartPeriod, setChartPeriod] = useState("1D"); // 1D, 1W, 1M, 1Y

  // Detailed stock properties (mock fundamentals)
  const getStockDetails = (symbol) => {
    const dataMap = {
      RELIANCE: { mcap: "₹19.2 Lakh Cr", pe: "26.4", div: "0.85%", low52: "₹2,220", high52: "₹3,020" },
      TCS: { mcap: "₹12.8 Lakh Cr", pe: "29.1", div: "1.15%", low52: "₹3,150", high52: "₹4,250" },
      HDFCBANK: { mcap: "₹11.6 Lakh Cr", pe: "18.2", div: "0.95%", low52: "₹1,380", high52: "₹1,750" },
      INFY: { mcap: "₹6.3 Lakh Cr", pe: "24.8", div: "2.10%", low52: "₹1,220", high52: "₹1,730" },
      SBI: { mcap: "₹5.8 Lakh Cr", pe: "11.2", div: "1.45%", low52: "₹520", high52: "₹840" },
      TATAMOTORS: { mcap: "₹3.4 Lakh Cr", pe: "15.6", div: "0.50%", low52: "₹480", high52: "₹1,050" },
    };
    return dataMap[symbol] || { mcap: "₹1.5 Lakh Cr", pe: "20.0", div: "1.00%", low52: "₹100", high52: "₹1,000" };
  };

  const getStockHoldingsQty = (symbol) => {
    const holding = holdings.find(h => h.symbol === symbol);
    return holding ? holding.quantity : 0;
  };

  const getStockHoldingsAvgPrice = (symbol) => {
    const holding = holdings.find(h => h.symbol === symbol);
    return holding ? holding.avgBuyPrice : 0;
  };

  // Generate historical SVG chart data for a stock
  const getStockHistoricalPoints = (stock, period) => {
    const randomSeed = stock.symbol.charCodeAt(0) + stock.symbol.charCodeAt(1);
    
    // Create consistent pseudo-random values based on period & price
    let count = 10;
    if (period === "1D") count = 10;
    else if (period === "1W") count = 15;
    else if (period === "1M") count = 20;
    else count = 25;

    let basePrice = stock.price * 0.95;
    let values = [];
    for (let i = 0; i < count; i++) {
      const p = Math.sin((i + randomSeed) * 0.5) * 0.03 + (i / count) * 0.05;
      values.push(basePrice * (1 + p));
    }
    // Set last element to current price
    values[values.length - 1] = stock.price;

    // SVG scaling
    const w = 500;
    const h = 160;
    const p = 15;
    const gw = w - p * 2;
    const gh = h - p * 2;

    const min = Math.min(...values) * 0.995;
    const max = Math.max(...values) * 1.005;
    const range = max - min || 1;

    const pts = values.map((val, idx) => {
      const x = p + (idx / (count - 1)) * gw;
      const y = h - p - ((val - min) / range) * gh;
      return { x, y };
    });

    const ptsString = pts.map(pt => `${pt.x},${pt.y}`).join(" ");
    const areaPtsString = `${pts[0].x},${h - p} ${ptsString} ${pts[pts.length - 1].x},${h - p}`;

    return { points: ptsString, areaPoints: areaPtsString, width: w, height: h, padding: p };
  };

  // Filter stocks
  const filteredStocks = stocks.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.symbol.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesWatchlist = !filterWatchlist || watchlist.includes(s.symbol);
    return matchesSearch && matchesWatchlist;
  });

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(val);
  };



  const handleExecuteTrade = (e) => {
    e.preventDefault();
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      alert("Please enter a valid quantity greater than 0");
      return;
    }

    if (tradeType === "BUY") {
      const totalCost = qty * selectedStock.price;
      if (totalCost > wallet) {
        alert("Insufficient balance to buy these shares!");
        return;
      }
      onBuyStock(selectedStock.symbol, qty, selectedStock.price);
    } else {
      const ownedQty = getStockHoldingsQty(selectedStock.symbol);
      if (qty > ownedQty) {
        alert(`Insufficient holdings! You only own ${ownedQty} shares of ${selectedStock.symbol}.`);
        return;
      }
      onSellStock(selectedStock.symbol, qty, selectedStock.price);
    }
    
    // Refresh local stock reference with latest price
    const updatedStock = stocks.find(s => s.symbol === selectedStock.symbol);
    if (updatedStock) setSelectedStock(updatedStock);
    alert(`Successfully completed ${tradeType} order for ${qty} shares of ${selectedStock.symbol}`);
  };

  return (
    <div className="stockhub-container">
      <div className="stockhub-header animate-fade-in">
        <div>
          <h1>Stock Market Terminal</h1>
          <p className="subtitle">Real-time simulator. Buy and sell major NSE/BSE stocks instantly with mock cash.</p>
        </div>
        <div className="search-wrap">
          <input
            type="text"
            className="stock-search-input"
            placeholder="Search stocks by name or ticker (e.g. Reliance, TCS)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="stockhub-body">
        {/* STOCK TICKERS LIST */}
        <div className="stock-list-panel card animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <div className="stock-list-tabs" style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            <button
              className={`tab-btn ${!filterWatchlist ? "active" : ""}`}
              onClick={() => setFilterWatchlist(false)}
              style={{
                background: !filterWatchlist ? "#00b386" : "rgba(30, 45, 66, 0.3)",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: "600"
              }}
            >
              All Assets
            </button>
            <button
              className={`tab-btn ${filterWatchlist ? "active" : ""}`}
              onClick={() => setFilterWatchlist(true)}
              style={{
                background: filterWatchlist ? "#00b386" : "rgba(30, 45, 66, 0.3)",
                color: "#fff",
                border: "none",
                padding: "6px 12px",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: "600"
              }}
            >
              Watchlist ({watchlist.length})
            </button>
          </div>
          <table className="stock-table">
            <thead>
              <tr>
                <th style={{ width: "30px" }}></th>
                <th>Company</th>
                <th>Ticker</th>
                <th style={{ textAlign: "right" }}>Price</th>
                <th style={{ textAlign: "right" }}>24h Change</th>
                <th style={{ textAlign: "right" }}>Portfolio Holdings</th>
              </tr>
            </thead>
            <tbody>
              {filteredStocks.map((s) => {
                const owned = getStockHoldingsQty(s.symbol);
                const isWatched = watchlist.includes(s.symbol);
                return (
                  <tr
                    key={s.symbol}
                    onClick={() => {
                      setSelectedStock(s);
                      setQuantity(1);
                      setTradeType("BUY");
                    }}
                    className={selectedStock?.symbol === s.symbol ? "selected-row" : ""}
                  >
                    <td
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWatchlist(s.symbol);
                      }}
                      style={{
                        cursor: "pointer",
                        fontSize: "16px",
                        color: isWatched ? "#f5a623" : "#6b8499",
                        textAlign: "center",
                        padding: "10px 0"
                      }}
                      title={isWatched ? "Remove from watchlist" : "Add to watchlist"}
                    >
                      {isWatched ? "★" : "☆"}
                    </td>
                    <td>
                      <div className="stock-cell-name">
                        <span className="stock-icon-circle">{s.symbol[0]}</span>
                        <div>
                          <span className="sc-name">{s.name}</span>
                          <span className="sc-sector">{getStockDetails(s.symbol).mcap} Mcap</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="stock-badge">{s.symbol}</span></td>
                    <td style={{ textAlign: "right", fontWeight: "700" }}>{formatCurrency(s.price)}</td>
                    <td style={{ textAlign: "right" }} className={s.up ? "up font-semibold" : "dn font-semibold"}>
                      {s.up ? "▲" : "▼"} {s.chg}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {owned > 0 ? (
                        <span className="holding-qty-badge">{owned} Share{owned > 1 ? "s" : ""}</span>
                      ) : (
                        <span className="text-muted">–</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* DETAILED STOCK TERMINAL / BUY-SELL MODAL */}
        <div className="stock-trading-panel">
          {selectedStock ? (
            <div className="trade-card card animate-fade-in">
              <div className="trade-card-header">
                <div>
                  <h2>{selectedStock.name}</h2>
                  <span className="stock-badge">{selectedStock.symbol}</span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="trade-price">{formatCurrency(selectedStock.price)}</div>
                  <span className={selectedStock.up ? "up" : "dn"}>
                    {selectedStock.chg} today
                  </span>
                </div>
              </div>

              {/* STOCK CHART */}
              <div className="stock-chart-box">
                <div className="chart-controls-wrapper" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <div className="chart-controls" style={{ display: "flex", gap: 6 }}>
                    {["1D", "1W", "1M", "1Y"].map(p => (
                      <button
                        key={p}
                        className={`chart-period-btn ${chartPeriod === p ? "active" : ""}`}
                        onClick={() => setChartPeriod(p)}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  
                  <div className="chart-type-selector" style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className={`chart-period-btn ${preferences.chartType === "line" ? "active" : ""}`}
                      onClick={() => onUpdatePreferences({ ...preferences, chartType: "line" })}
                      style={{ fontSize: 11, padding: "4px 8px" }}
                    >
                      Line
                    </button>
                    <button
                      type="button"
                      className={`chart-period-btn ${preferences.chartType === "candlestick" ? "active" : ""}`}
                      onClick={() => onUpdatePreferences({ ...preferences, chartType: "candlestick" })}
                      style={{ fontSize: 11, padding: "4px 8px" }}
                    >
                      Candles
                    </button>
                  </div>
                </div>

                {preferences.chartType === "candlestick" ? (
                  <CandlestickChart stock={selectedStock} period={chartPeriod} />
                ) : (
                  (() => {
                    const chartData = getStockHistoricalPoints(selectedStock, chartPeriod);
                    return (
                      <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="svg-stock-chart">
                        <defs>
                          <linearGradient id={`grad-${selectedStock.symbol}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#00b386" stopOpacity="0.25" />
                            <stop offset="100%" stopColor="#00b386" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>
                        <polygon points={chartData.areaPoints} fill={`url(#grad-${selectedStock.symbol})`} />
                        <polyline points={chartData.points} fill="none" stroke="#00b386" strokeWidth="2.5" />
                      </svg>
                    );
                  })()
                )}
              </div>

              {/* FUNDAMENTALS */}
              <div className="fundamentals-grid">
                <div className="f-item"><span className="f-label">Market Cap</span><span className="f-val">{getStockDetails(selectedStock.symbol).mcap}</span></div>
                <div className="f-item"><span className="f-label">P/E Ratio</span><span className="f-val">{getStockDetails(selectedStock.symbol).pe}</span></div>
                <div className="f-item"><span className="f-label">Div Yield</span><span className="f-val">{getStockDetails(selectedStock.symbol).div}</span></div>
                <div className="f-item"><span className="f-label">52W Low/High</span><span className="f-val" style={{ fontSize: 11 }}>{getStockDetails(selectedStock.symbol).low52} - {getStockDetails(selectedStock.symbol).high52}</span></div>
              </div>

              {/* PORTFOLIO STATUS */}
              <div className="portfolio-stats-box">
                <h4>My Holdings</h4>
                <div className="p-stats-grid">
                  <div>
                    <span className="ps-label">Quantity</span>
                    <span className="ps-val">{getStockHoldingsQty(selectedStock.symbol)}</span>
                  </div>
                  <div>
                    <span className="ps-label">Avg. Cost</span>
                    <span className="ps-val">{formatCurrency(getStockHoldingsAvgPrice(selectedStock.symbol))}</span>
                  </div>
                  <div>
                    <span className="ps-label">Current Value</span>
                    <span className="ps-val">
                      {formatCurrency(getStockHoldingsQty(selectedStock.symbol) * selectedStock.price)}
                    </span>
                  </div>
                </div>
              </div>

              {/* TRADING ACTIONS */}
              <div className="trading-execution-box">
                <div className="trade-tabs">
                  <button
                    className={`trade-tab-btn buy ${tradeType === "BUY" ? "active" : ""}`}
                    onClick={() => setTradeType("BUY")}
                  >
                    BUY
                  </button>
                  <button
                    className={`trade-tab-btn sell ${tradeType === "SELL" ? "active" : ""}`}
                    onClick={() => setTradeType("SELL")}
                  >
                    SELL
                  </button>
                </div>

                <form onSubmit={handleExecuteTrade} className="trade-form">
                  <div className="trade-form-row">
                    <label>Quantity (Shares)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                      required
                    />
                  </div>

                  <div className="trade-form-pricing">
                    <div className="pricing-row">
                      <span>Market Price</span>
                      <span>{formatCurrency(selectedStock.price)}</span>
                    </div>
                    <div className="pricing-row total">
                      <span>Total Amount</span>
                      <span style={{ color: tradeType === "BUY" ? "#00b386" : "#ff6b6b" }}>
                        {formatCurrency(quantity * selectedStock.price)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className={`btn-trade-execute ${tradeType === "BUY" ? "buy" : "sell"}`}
                  >
                    Execute {tradeType} Order
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="trade-placeholder card">
              <span className="ph-icon">📊</span>
              <h3>Select a Stock</h3>
              <p>Select a stock from the terminal list to view detailed analytics, performance charts, and place mock Buy or Sell orders.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
