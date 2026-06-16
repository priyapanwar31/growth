import { useState } from "react";

export default function Dashboard({ userName, wallet, holdings, funds, optionsPositions, onNavigate }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  // Calculate stats
  const totalStocksValue = holdings.reduce((sum, h) => sum + h.quantity * h.currentPrice, 0);
  const totalStocksInvested = holdings.reduce((sum, h) => sum + h.quantity * h.avgBuyPrice, 0);
  const totalFundsValue = funds.reduce((sum, f) => sum + f.currentValue, 0);
  const totalFundsInvested = funds.reduce((sum, f) => sum + f.invested, 0);
  const optionsMargin = optionsPositions.reduce((sum, op) => sum + op.margin, 0);
  
  // Total assets
  const totalInvested = totalStocksInvested + totalFundsInvested + optionsMargin;
  const currentInvestmentValue = totalStocksValue + totalFundsValue + optionsMargin;
  const netWorth = wallet + currentInvestmentValue;
  const totalGain = currentInvestmentValue - totalInvested;
  const totalGainPercent = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  // Let's create mock historical data for the chart based on current networth
  // We'll generate a 7-day trend
  const mockHistory = [
    { day: "Mon", value: 485000 },
    { day: "Tue", value: 492000 },
    { day: "Wed", value: 488000 },
    { day: "Thu", value: 495000 },
    { day: "Fri", value: 502000 },
    { day: "Sat", value: netWorth - 5000 },
    { day: "Sun", value: netWorth }
  ];

  // SVG Chart sizing & points
  const chartHeight = 160;
  const chartWidth = 560;
  const padding = 20;
  const graphHeight = chartHeight - padding * 2;
  const graphWidth = chartWidth - padding * 2;

  const minVal = Math.min(...mockHistory.map(h => h.value)) * 0.99;
  const maxVal = Math.max(...mockHistory.map(h => h.value)) * 1.01;
  const valRange = maxVal - minVal || 1;

  const points = mockHistory.map((item, index) => {
    const x = padding + (index / (mockHistory.length - 1)) * graphWidth;
    const y = chartHeight - padding - ((item.value - minVal) / valRange) * graphHeight;
    return { x, y, ...item };
  });

  const pointsString = points.map(p => `${p.x},${p.y}`).join(" ");
  const areaPointsString = `${points[0].x},${chartHeight - padding} ${pointsString} ${points[points.length - 1].x},${chartHeight - padding}`;

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-welcome animate-fade-in">
        <h1>Welcome, {userName || "Guest"}!</h1>
        <p className="subtitle">Track your mock net worth, active stock holdings, SIP portfolios, and active options.</p>
      </div>

      {/* METRIC CARDS */}
      <div className="metrics-grid">
        <div className="metric-card main-nw animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <div className="m-label">Net Worth</div>
          <div className="m-val">{formatCurrency(netWorth)}</div>
          <div className={`m-sub ${totalGain >= 0 ? "up" : "dn"}`}>
            {totalGain >= 0 ? "▲" : "▼"} {formatCurrency(Math.abs(totalGain))} ({totalGainPercent.toFixed(2)}% returns)
          </div>
        </div>

        <div className="metric-card animate-fade-in" style={{ animationDelay: "0.1s" }}>
          <div className="m-label">Cash Balance (Buying Power)</div>
          <div className="m-val">{formatCurrency(wallet)}</div>
          <div className="m-sub text-muted">Ready for deployment</div>
        </div>

        <div className="metric-card animate-fade-in" style={{ animationDelay: "0.15s" }}>
          <div className="m-label">Total Investments</div>
          <div className="m-val">{formatCurrency(currentInvestmentValue)}</div>
          <div className="m-sub">
            Stocks: {formatCurrency(totalStocksValue)} | Funds: {formatCurrency(totalFundsValue)}
          </div>
        </div>
      </div>

      <div className="dashboard-content-layout">
        {/* CHART SECTION */}
        <div className="dashboard-chart-section card">
          <div className="card-header">
            <h3>Net Worth Performance</h3>
            <span className="badge-live">7-Day Trend</span>
          </div>

          <div className="svg-chart-container">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="svg-chart">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00b386" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#00b386" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} stroke="#1a2e44" strokeWidth="0.5" strokeDasharray="3,3" />
              <line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} stroke="#1a2e44" strokeWidth="0.5" strokeDasharray="3,3" />
              <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="#1a2e44" strokeWidth="0.5" />

              {/* Area path */}
              <polygon points={areaPointsString} fill="url(#chartGrad)" />

              {/* Line path */}
              <polyline points={pointsString} fill="none" stroke="#00b386" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

              {/* Data points */}
              {points.map((p, i) => (
                <g key={i}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={hoverIndex === i ? 6 : 4}
                    fill={hoverIndex === i ? "#fff" : "#00b386"}
                    stroke="#00b386"
                    strokeWidth={hoverIndex === i ? 3 : 1.5}
                    style={{ cursor: "pointer", transition: "r 0.2s" }}
                    onMouseEnter={() => setHoverIndex(i)}
                    onMouseLeave={() => setHoverIndex(null)}
                  />
                  {/* Tooltip hover detector */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={18}
                    fill="transparent"
                    onMouseEnter={() => setHoverIndex(i)}
                    onMouseLeave={() => setHoverIndex(null)}
                  />
                </g>
              ))}
            </svg>

            {/* Tooltip Overlay */}
            {hoverIndex !== null && (
              <div
                className="chart-tooltip"
                style={{
                  position: "absolute",
                  left: `${(points[hoverIndex].x / chartWidth) * 100}%`,
                  top: `${(points[hoverIndex].y / chartHeight) * 100 - 35}%`,
                  transform: "translateX(-50%)"
                }}
              >
                <div className="tooltip-val">{formatCurrency(points[hoverIndex].value)}</div>
                <div className="tooltip-day">{points[hoverIndex].day}</div>
              </div>
            )}
          </div>

          <div className="chart-x-labels">
            {mockHistory.map((h) => (
              <span key={h.day} className="x-label">{h.day}</span>
            ))}
          </div>
        </div>

        {/* PORTFOLIO SUMMARY HOLDINGS */}
        <div className="dashboard-holdings-preview card">
          <div className="card-header">
            <h3>My Assets</h3>
            <span className="card-action" onClick={() => onNavigate("stocks")}>View All</span>
          </div>

          {holdings.length === 0 && funds.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📁</span>
              <p>Your portfolio is currently empty.</p>
              <button className="btn-primary" onClick={() => onNavigate("stocks")}>Invest in Stocks</button>
            </div>
          ) : (
            <div className="dashboard-holdings-list">
              {holdings.map((h) => {
                const stockVal = h.quantity * h.currentPrice;
                const stockCost = h.quantity * h.avgBuyPrice;
                const stockGain = stockVal - stockCost;
                const stockGainPercent = (stockGain / stockCost) * 100;
                return (
                  <div key={h.symbol} className="holding-preview-row">
                    <div className="hp-left">
                      <span className="hp-symbol">{h.symbol}</span>
                      <span className="hp-qty">{h.quantity} shares</span>
                    </div>
                    <div className="hp-right">
                      <span className="hp-value">{formatCurrency(stockVal)}</span>
                      <span className={`hp-gain ${stockGain >= 0 ? "up" : "dn"}`}>
                        {stockGain >= 0 ? "+" : ""}{stockGainPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}

              {funds.map((f) => {
                const fundGain = f.currentValue - f.invested;
                const fundGainPercent = (fundGain / f.invested) * 100;
                return (
                  <div key={f.name} className="holding-preview-row">
                    <div className="hp-left">
                      <span className="hp-symbol fund-indicator">MF</span>
                      <span className="hp-symbol-name">{f.name.split(" ")[0]} ...</span>
                    </div>
                    <div className="hp-right">
                      <span className="hp-value">{formatCurrency(f.currentValue)}</span>
                      <span className={`hp-gain ${fundGain >= 0 ? "up" : "dn"}`}>
                        {fundGain >= 0 ? "+" : ""}{fundGainPercent.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* QUICK LAUNCH ACTIONS */}
      <div className="quick-actions-section">
        <h3>Fast Simulator Controls</h3>
        <div className="actions-grid">
          <div className="action-tile" onClick={() => onNavigate("stocks")}>
            <div className="tile-icon">📈</div>
            <h4>Stocks Term</h4>
            <p>Buy/Sell Bluechips</p>
          </div>
          <div className="action-tile" onClick={() => onNavigate("funds")}>
            <div className="tile-icon">💼</div>
            <h4>SIP Builder</h4>
            <p>Direct Mutual Funds</p>
          </div>
          <div className="action-tile" onClick={() => onNavigate("fno")}>
            <div className="tile-icon">⚡</div>
            <h4>Option Terminal</h4>
            <p>Derivative chains</p>
          </div>
          <div className="action-tile" onClick={() => onNavigate("calculators")}>
            <div className="tile-icon">🧮</div>
            <h4>Calculators</h4>
            <p>SIP & Lumpsum planners</p>
          </div>
        </div>
      </div>
    </div>
  );
}
