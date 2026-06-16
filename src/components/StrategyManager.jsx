import { useState } from "react";

export default function StrategyManager({
  stocks,
  strategies = [],
  botLogs = [],
  botStats = { totalTrades: 0, wins: 0, totalProfit: 0 },
  onCreateStrategy,
  onToggleStrategy,
  onDeleteStrategy,
  onClearLogs
}) {
  const [name, setName] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState("RELIANCE");
  const [triggerType, setTriggerType] = useState("PRICE"); // PRICE, RSI_14, SMA_20, SMA_50, VOLATILITY
  const [condition, setCondition] = useState("<"); // <, >
  const [value, setValue] = useState("");
  const [action, setAction] = useState("BUY"); // BUY, SELL
  const [quantity, setQuantity] = useState("10");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !value || !quantity) {
      alert("Please fill out all fields.");
      return;
    }

    const ruleTrigger = `${selectedSymbol}:${triggerType}`;
    const ruleAction = `${action}:${quantity}`;

    onCreateStrategy({
      name: name.trim(),
      ruleTrigger,
      ruleCondition: condition,
      ruleValue: value,
      ruleAction
    });

    // Reset form
    setName("");
    setValue("");
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR"
    }).format(val);
  };

  const getCleanTriggerText = (ruleTrigger) => {
    if (!ruleTrigger) return "";
    const [symbol, trigger] = ruleTrigger.split(":");
    const mapping = {
      PRICE: "Price",
      RSI_14: "RSI (14)",
      SMA_20: "SMA (20)",
      SMA_50: "SMA (50)",
      VOLATILITY: "Volatility (%)"
    };
    return `${symbol} ${mapping[trigger] || trigger}`;
  };

  const getCleanActionText = (ruleAction) => {
    if (!ruleAction) return "";
    const [act, qty] = ruleAction.split(":");
    return `${act === "BUY" ? "🟢 Buy" : "🔴 Sell"} ${qty} Units`;
  };

  const winRate = botStats.totalTrades > 0 ? (botStats.wins / botStats.totalTrades) * 100 : 0;

  return (
    <div className="strategy-manager-container">
      <div className="analytics-header animate-fade-in" style={{ marginBottom: 20 }}>
        <h1>Algorithmic Trading Bot</h1>
        <p className="subtitle">Build custom rules to trigger automated trades based on price or technical indicators.</p>
      </div>

      <div className="strategy-layout">
        {/* RULE BUILDER CARD */}
        <div className="strategy-builder card animate-fade-in">
          <h3>Create Strategy Rule</h3>
          <form onSubmit={handleSubmit} style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="form-group">
              <label>Strategy Name</label>
              <input
                type="text"
                placeholder="e.g. RSI Oversold BUY"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="form-control"
              />
            </div>

            <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="form-group">
                <label>Select Asset</label>
                <select
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value)}
                  className="form-control"
                >
                  {stocks.map(s => (
                    <option key={s.symbol} value={s.symbol}>{s.symbol} ({s.name})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Trigger Metric</label>
                <select
                  value={triggerType}
                  onChange={(e) => setTriggerType(e.target.value)}
                  className="form-control"
                >
                  <option value="PRICE">Market Price (₹)</option>
                  <option value="RSI_14">RSI (14)</option>
                  <option value="SMA_20">SMA-20 (₹)</option>
                  <option value="SMA_50">SMA-50 (₹)</option>
                  <option value="VOLATILITY">Volatility (%)</option>
                </select>
              </div>
            </div>

            <div className="form-row" style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: 10 }}>
              <div className="form-group">
                <label>Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="form-control"
                >
                  <option value="<">&lt; (Less)</option>
                  <option value=">">&gt; (Greater)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Trigger Target Value</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 30 or 2800"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  required
                  className="form-control"
                />
              </div>
            </div>

            <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="form-group">
                <label>Action</label>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  className="form-control"
                >
                  <option value="BUY">BUY Asset</option>
                  <option value="SELL">SELL Asset</option>
                </select>
              </div>

              <div className="form-group">
                <label>Quantity</label>
                <input
                  type="number"
                  min="1"
                  placeholder="e.g. 10"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                  required
                  className="form-control"
                />
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ padding: "10px", marginTop: 6 }}>
              ⚡ Add Rule to Bot
            </button>
          </form>
        </div>

        {/* ACTIVE STRATEGIES LIST */}
        <div className="active-strategies-panel card animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3>Active Strategy Registry</h3>
            <span className="badge-live">Live Evaluator Running</span>
          </div>

          {strategies.length === 0 ? (
            <div className="empty-state" style={{ height: 200 }}>
              <span className="empty-icon">🤖</span>
              <p>No trading strategies created yet. Construct a rule to deploy the automated bot.</p>
            </div>
          ) : (
            <div className="strategies-list" style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 14 }}>
              {strategies.map(strat => (
                <div
                  key={strat.id}
                  className="strategy-item-row"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 16px",
                    borderRadius: "10px",
                    background: "rgba(30, 45, 66, 0.4)",
                    border: strat.isActive ? "1px solid rgba(0, 224, 154, 0.25)" : "1px solid #1e2d42"
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <strong style={{ fontSize: 13, color: "#fff" }}>{strat.name}</strong>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11, color: "#ccd9e8" }}>
                      <span>If <strong>{getCleanTriggerText(strat.ruleTrigger)}</strong> {strat.ruleCondition} {strat.ruleValue}</span>
                      <span>➜</span>
                      <strong>{getCleanActionText(strat.ruleAction)}</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {/* Toggle Switch */}
                    <label className="switch-control" style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={strat.isActive}
                        onChange={() => onToggleStrategy(strat.id, !strat.isActive)}
                        style={{ marginRight: 6 }}
                      />
                      <span style={{ fontSize: 11, color: strat.isActive ? "#00e09a" : "#6b8499" }}>
                        {strat.isActive ? "Active" : "Paused"}
                      </span>
                    </label>

                    {/* Delete button */}
                    <button
                      className="btn-delete-icon"
                      onClick={() => onDeleteStrategy(strat.id)}
                      style={{ background: "none", border: "none", color: "#ff6b6b", cursor: "pointer", fontSize: 14 }}
                      title="Delete Rule"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOT METRICS & LEDGER */}
      <div className="bot-performance-row grid animate-fade-in" style={{ animationDelay: "0.1s", marginTop: 24, display: "grid", gridTemplateColumns: "250px 1fr", gap: 24 }}>
        {/* STATS */}
        <div className="bot-stats-card card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <h3>Bot Performance</h3>
          <div style={{ margin: "14px 0", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ color: "#6b8499" }}>Automated Trades:</span>
              <strong style={{ color: "#fff" }}>{botStats.totalTrades}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ color: "#6b8499" }}>Success Win Rate:</span>
              <strong style={{ color: winRate >= 50 ? "#00e09a" : "#ff6b6b" }}>
                {winRate.toFixed(1)}%
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ color: "#6b8499" }}>Total P&L:</span>
              <strong style={{ color: botStats.totalProfit >= 0 ? "#00e09a" : "#ff6b6b" }}>
                {botStats.totalProfit >= 0 ? "+" : ""}{formatCurrency(botStats.totalProfit)}
              </strong>
            </div>
          </div>
          <div className="pnl-meter" style={{ height: 6, background: "#1e2d42", borderRadius: 3, overflow: "hidden", position: "relative" }}>
            <div
              style={{
                height: "100%",
                background: botStats.totalProfit >= 0 ? "#00e09a" : "#ff6b6b",
                width: `${Math.min(100, Math.max(0, 50 + (botStats.totalProfit / 10000) * 50))}%`
              }}
            />
          </div>
        </div>

        {/* LOGS LEDGER */}
        <div className="bot-ledger card" style={{ maxHeight: 250, overflowY: "auto" }}>
          <div className="card-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3>Automated Order Log</h3>
            {botLogs.length > 0 && (
              <button
                onClick={onClearLogs}
                style={{ background: "none", border: "none", color: "#6b8499", cursor: "pointer", fontSize: 11 }}
              >
                Clear History
              </button>
            )}
          </div>
          <div className="ledger-table-wrap" style={{ marginTop: 10 }}>
            {botLogs.length === 0 ? (
              <div className="empty-state" style={{ height: 120, padding: 20 }}>
                <p style={{ fontSize: 12, color: "#6b8499" }}>No orders triggered yet by active strategy rules.</p>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #1e2d42", color: "#6b8499", textAlign: "left" }}>
                    <th style={{ padding: "6px 0" }}>Time</th>
                    <th>Strategy</th>
                    <th>Action</th>
                    <th>Asset</th>
                    <th style={{ textAlign: "right" }}>Execution rate</th>
                    <th style={{ textAlign: "right" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {botLogs.slice().reverse().map((log, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(30, 45, 66, 0.4)", color: "#ccd9e8" }}>
                      <td style={{ padding: "8px 0", color: "#6b8499" }}>{log.time}</td>
                      <td><strong>{log.name}</strong></td>
                      <td style={{ color: log.action === "BUY" ? "#00e09a" : "#ff6b6b", fontWeight: "700" }}>{log.action}</td>
                      <td><span className="stock-badge" style={{ padding: "1px 4px", fontSize: 10 }}>{log.symbol}</span></td>
                      <td style={{ textAlign: "right" }}>{formatCurrency(log.rate)}</td>
                      <td style={{ textAlign: "right", color: log.status.includes("Fail") ? "#ff6b6b" : "#00e09a" }}>
                        {log.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
