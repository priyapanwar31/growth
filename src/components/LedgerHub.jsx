import { useState } from "react";

export default function LedgerHub({ transactions }) {
  const [filterType, setFilterType] = useState("ALL"); // ALL, STOCKS, FUNDS, OPTIONS

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(val);
  };

  const filtered = transactions.filter((t) => {
    if (filterType === "ALL") return true;
    if (filterType === "STOCKS") return t.category === "STOCKS";
    if (filterType === "FUNDS") return t.category === "FUNDS";
    if (filterType === "OPTIONS") return t.category === "OPTIONS";
    return true;
  });

  return (
    <div className="ledger-container">
      <div className="ledger-header animate-fade-in">
        <h1>Transaction Ledger</h1>
        <p className="subtitle">Audit logs of all your buying, selling, SIP allocations, and squared-off derivatives contracts.</p>
      </div>

      {/* FILTER CONTROLS */}
      <div className="ledger-filters animate-fade-in">
        {["ALL", "STOCKS", "FUNDS", "OPTIONS"].map((f) => (
          <button
            key={f}
            className={`filter-btn ${filterType === f ? "active" : ""}`}
            onClick={() => setFilterType(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {/* TRANSACTION TABLE */}
      <div className="ledger-table-card card animate-fade-in" style={{ animationDelay: "0.05s" }}>
        {filtered.length === 0 ? (
          <div className="empty-state" style={{ padding: "48px 0" }}>
            <span className="empty-icon" style={{ fontSize: 32 }}>📋</span>
            <p>No transactions logged under this filter category yet.</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Product / Description</th>
                  <th>Type</th>
                  <th style={{ textAlign: "right" }}>Quantity</th>
                  <th style={{ textAlign: "right" }}>Execution Rate</th>
                  <th style={{ textAlign: "right" }}>Total Cost / Credit</th>
                  <th style={{ textAlign: "right" }}>Wallet Balance After</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t, idx) => {
                  const isCredit = t.type.includes("SELL") || t.type.includes("SQUARE_OFF") || t.type.includes("REDEEM");
                  return (
                    <tr key={t.id || idx}>
                      <td className="ledger-time">
                        {new Date(t.timestamp).toLocaleDateString("en-IN")} <br />
                        <span className="time-sub">{new Date(t.timestamp).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</span>
                      </td>
                      <td className="ledger-desc">
                        <strong>{t.description}</strong> <br />
                        <span className="desc-sub">{t.category}</span>
                      </td>
                      <td>
                        <span className={`ledger-type-badge ${t.type.toLowerCase().replace("_", "-")}`}>
                          {t.type}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>{t.quantity.toLocaleString()}</td>
                      <td style={{ textAlign: "right", fontWeight: "600" }}>{formatCurrency(t.rate)}</td>
                      <td
                        style={{ textAlign: "right", fontWeight: "700" }}
                        className={isCredit ? "up" : "dn"}
                      >
                        {isCredit ? "+" : "-"}{formatCurrency(t.amount)}
                      </td>
                      <td style={{ textAlign: "right", color: "#6b8499" }}>{formatCurrency(t.walletAfter)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
