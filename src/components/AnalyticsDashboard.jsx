
export default function AnalyticsDashboard({
  stocks,
  calculatedMetrics = {},
  preferences = { selectedIndicators: ["RSI", "SMA-20", "SMA-50", "Volatility"] },
  onUpdatePreferences
}) {
  // Available indicator options
  const availableIndicators = [
    { key: "SMA-20", label: "Simple Moving Average (20-tick)" },
    { key: "SMA-50", label: "Simple Moving Average (50-tick)" },
    { key: "RSI", label: "Relative Strength Index (RSI-14)" },
    { key: "Volatility", label: "Rolling Volatility (%)" }
  ];

  const handleIndicatorToggle = (indicatorKey) => {
    let current = [...preferences.selectedIndicators];
    if (current.includes(indicatorKey)) {
      current = current.filter(item => item !== indicatorKey);
    } else {
      current.push(indicatorKey);
    }
    onUpdatePreferences({ ...preferences, selectedIndicators: current });
  };

  const formatCurrency = (val) => {
    if (val === null || val === undefined) return "Calculating...";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(val);
  };

  const formatPercentage = (val) => {
    if (val === null || val === undefined) return "Calculating...";
    return `${val.toFixed(2)}%`;
  };

  const formatRSI = (val) => {
    if (val === null || val === undefined) return "Calculating...";
    return val.toFixed(1);
  };

  // Condition signal mapping
  const getSignalBadge = (symbol) => {
    const metrics = calculatedMetrics[symbol];
    if (!metrics) return null;

    const rsi = metrics.rsi;
    const price = stocks.find(s => s.symbol === symbol)?.price || 0;
    const sma50 = metrics.sma50;

    let signals = [];
    if (rsi !== null && rsi < 30) {
      signals.push(<span key="rsi-buy" className="badge-live success" style={{ fontSize: 10, padding: "2px 6px" }}>🔍 Oversold (RSI: {rsi.toFixed(1)})</span>);
    } else if (rsi !== null && rsi > 70) {
      signals.push(<span key="rsi-sell" className="badge-live danger" style={{ fontSize: 10, padding: "2px 6px" }}>⚠️ Overbought (RSI: {rsi.toFixed(1)})</span>);
    }

    if (price && sma50) {
      if (price > sma50) {
        signals.push(<span key="trend-bull" className="badge-live success" style={{ fontSize: 10, padding: "2px 6px" }}>📈 Bullish Core</span>);
      } else {
        signals.push(<span key="trend-bear" className="badge-live danger" style={{ fontSize: 10, padding: "2px 6px" }}>📉 Bearish Core</span>);
      }
    }

    if (signals.length === 0) {
      signals.push(<span key="neutral" className="badge-live neutral" style={{ fontSize: 10, padding: "2px 6px", background: "#334155", color: "#e2e8f0" }}>😐 Neutral</span>);
    }

    return (
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {signals}
      </div>
    );
  };

  return (
    <div className="analytics-dashboard-container">
      <div className="analytics-header animate-fade-in" style={{ marginBottom: 20 }}>
        <h1>Technical Analytics Dashboard</h1>
        <p className="subtitle">Track live-calculating moving averages, momentum indicators, and historical standard deviations.</p>
      </div>

      {/* METRIC VISIBILITY CONFIG PANEL */}
      <div className="analytics-controls card animate-fade-in" style={{ marginBottom: 20 }}>
        <h3>Dashboard Display Configuration</h3>
        <p className="subtitle" style={{ fontSize: 12, margin: "4px 0 12px 0" }}>Toggle columns to customize your trading analytics grid. Preferences automatically persist to your user session.</p>
        
        <div className="indicators-checkbox-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {availableIndicators.map(ind => {
            const checked = preferences.selectedIndicators.includes(ind.key);
            return (
              <label
                key={ind.key}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontSize: 13,
                  cursor: "pointer",
                  fontWeight: "600",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  background: checked ? "rgba(0, 224, 154, 0.08)" : "rgba(30, 45, 66, 0.2)",
                  border: checked ? "1px solid rgba(0, 224, 154, 0.3)" : "1px solid #1e2d42",
                  transition: "all 0.2s"
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleIndicatorToggle(ind.key)}
                  style={{ accentColor: "#00e09a" }}
                />
                <span>{ind.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* MAIN ANALYTICS GRID TABLE */}
      <div className="analytics-table-card card animate-fade-in" style={{ animationDelay: "0.05s" }}>
        <div className="table-responsive">
          <table className="stock-table" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "1px solid #1e2d42" }}>
                <th style={{ padding: "12px 8px" }}>Asset Name</th>
                <th>Ticker</th>
                <th style={{ textAlign: "right" }}>Live Price</th>
                {preferences.selectedIndicators.includes("SMA-20") && <th style={{ textAlign: "right" }}>SMA-20</th>}
                {preferences.selectedIndicators.includes("SMA-50") && <th style={{ textAlign: "right" }}>SMA-50</th>}
                {preferences.selectedIndicators.includes("RSI") && <th style={{ textAlign: "right" }}>RSI-14</th>}
                {preferences.selectedIndicators.includes("Volatility") && <th style={{ textAlign: "right" }}>Volatility</th>}
                <th style={{ paddingLeft: "16px" }}>Technical Signals</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map(stock => {
                const metrics = calculatedMetrics[stock.symbol] || { sma20: null, sma50: null, rsi: null, volatility: null };
                return (
                  <tr key={stock.symbol} style={{ borderBottom: "1px solid rgba(30, 45, 66, 0.4)" }}>
                    <td style={{ padding: "14px 8px" }}>
                      <div className="stock-cell-name" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="stock-icon-circle" style={{ width: 28, height: 28, fontSize: 12 }}>
                          {stock.symbol[0]}
                        </span>
                        <div>
                          <strong style={{ fontSize: 13, color: "#fff" }}>{stock.name}</strong>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="stock-badge">{stock.symbol}</span>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: "700", color: "#fff" }}>
                      {formatCurrency(stock.price)}
                    </td>
                    
                    {preferences.selectedIndicators.includes("SMA-20") && (
                      <td style={{ textAlign: "right", color: metrics.sma20 ? "#ccd9e8" : "#6b8499" }}>
                        {metrics.sma20 ? formatCurrency(metrics.sma20) : "Calculating..."}
                      </td>
                    )}
                    
                    {preferences.selectedIndicators.includes("SMA-50") && (
                      <td style={{ textAlign: "right", color: metrics.sma50 ? "#ccd9e8" : "#6b8499" }}>
                        {metrics.sma50 ? formatCurrency(metrics.sma50) : "Calculating..."}
                      </td>
                    )}
                    
                    {preferences.selectedIndicators.includes("RSI") && (
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: "700",
                          color: metrics.rsi === null ? "#6b8499" : (metrics.rsi < 30 ? "#00e09a" : (metrics.rsi > 70 ? "#ff6b6b" : "#ccd9e8"))
                        }}
                      >
                        {metrics.rsi !== null ? formatRSI(metrics.rsi) : "Calculating..."}
                      </td>
                    )}
                    
                    {preferences.selectedIndicators.includes("Volatility") && (
                      <td style={{ textAlign: "right", color: metrics.volatility ? "#ccd9e8" : "#6b8499" }}>
                        {metrics.volatility !== null ? formatPercentage(metrics.volatility) : "Calculating..."}
                      </td>
                    )}

                    <td style={{ paddingLeft: "16px" }}>
                      {getSignalBadge(stock.symbol)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
