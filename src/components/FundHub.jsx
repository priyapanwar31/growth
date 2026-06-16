import { useState } from "react";

export default function FundHub({ funds, wallet, onInvestFund, onRedeemFund }) {
  const [selectedFund, setSelectedFund] = useState(null);
  const [investType, setInvestType] = useState("SIP"); // SIP or LUMPSUM
  const [amount, setAmount] = useState(5000);
  const [sipDate, setSipDate] = useState("10"); // 1st to 28th

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(val);
  };

  const handleInvest = (e) => {
    e.preventDefault();
    const invAmount = parseFloat(amount);
    if (isNaN(invAmount) || invAmount <= 0) {
      alert("Please enter a valid investment amount");
      return;
    }

    if (investType === "SIP" && invAmount < 500) {
      alert("Minimum SIP amount is ₹500");
      return;
    }
    if (investType === "LUMPSUM" && invAmount < 1000) {
      alert("Minimum Lumpsum amount is ₹1,000");
      return;
    }

    if (invAmount > wallet) {
      alert("Insufficient wallet balance for this investment!");
      return;
    }

    onInvestFund(selectedFund.name, selectedFund.tag, investType, invAmount, sipDate);
    alert(`Successfully started ${investType === "SIP" ? "monthly SIP of" : "lumpsum investment of"} ${formatCurrency(invAmount)} in ${selectedFund.name}`);
    setAmount(5000);
  };

  const handleRedeem = (fundName) => {
    const existing = funds.find(f => f.name === fundName);
    if (!existing) return;

    if (confirm(`Are you sure you want to redeem your complete holding in ${fundName}?\nYou will receive ${formatCurrency(existing.currentValue)} in cash.`)) {
      onRedeemFund(fundName);
      alert(`Successfully redeemed all units of ${fundName}. Cash balance updated.`);
    }
  };

  const categories = [
    {
      name: "Quant Small Cap Fund Direct Growth",
      tag: "Small Cap",
      r1: "+38.4%",
      r3: "+42.1%",
      size: "₹21,430 Cr",
      risk: "Very High Risk",
      desc: "Invests in high-growth small capitalization companies with dynamic momentum-based asset allocation."
    },
    {
      name: "HDFC Mid-Cap Opportunities Direct",
      tag: "Mid Cap",
      r1: "+29.6%",
      r3: "+31.8%",
      size: "₹68,912 Cr",
      risk: "High Risk",
      desc: "Diversified mid-cap portfolio aimed at long term capital appreciation from emerging market leaders."
    },
    {
      name: "Parag Parikh Flexi Cap Direct Growth",
      tag: "Flexi Cap",
      r1: "+22.8%",
      r3: "+24.4%",
      size: "₹58,240 Cr",
      risk: "High Risk",
      desc: "Flexible equity fund that allocates across large, mid, and small cap stocks, including international technology giants."
    },
    {
      name: "SBI Bluechip Fund Direct Growth",
      tag: "Large Cap",
      r1: "+18.2%",
      r3: "+19.6%",
      size: "₹42,500 Cr",
      risk: "Moderate Risk",
      desc: "Stable growth oriented fund investing in large, well-established market leaders with strong balance sheets."
    },
    {
      name: "Mirae Asset Tax Saver Fund Direct",
      tag: "ELSS (Tax Saver)",
      r1: "+24.5%",
      r3: "+25.8%",
      size: "₹22,100 Cr",
      risk: "High Risk",
      desc: "Equity linked savings scheme offering tax benefits under Section 80C alongside capital appreciation."
    }
  ];

  return (
    <div className="fundhub-container">
      <div className="fundhub-header animate-fade-in">
        <h1>Direct Mutual Funds</h1>
        <p className="subtitle">Zero commission, direct mutual funds. Build long-term compound wealth via SIP or lump sum.</p>
      </div>

      <div className="fundhub-body">
        {/* FUNDS CATALOG */}
        <div className="fund-catalog card animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <h3>Available Funds</h3>
          <div className="fund-list-grid">
            {categories.map((fund) => (
              <div
                key={fund.name}
                className={`catalog-fund-card ${selectedFund?.name === fund.name ? "selected" : ""}`}
                onClick={() => setSelectedFund(fund)}
              >
                <div className="cfc-top">
                  <div>
                    <h4>{fund.name}</h4>
                    <span className="fund-tag">{fund.tag}</span>
                  </div>
                  <span className="cfc-risk">{fund.risk}</span>
                </div>
                <p className="cfc-desc">{fund.desc}</p>
                <div className="cfc-returns">
                  <div className="cfc-ret-box">
                    <span className="crb-lbl">1Y Returns</span>
                    <span className="crb-val">{fund.r1}</span>
                  </div>
                  <div className="cfc-ret-box">
                    <span className="crb-lbl">3Y Returns</span>
                    <span className="crb-val">{fund.r3}</span>
                  </div>
                  <div className="cfc-ret-box">
                    <span className="crb-lbl">AUM</span>
                    <span className="crb-val" style={{ color: "#6b8499" }}>{fund.size}</span>
                  </div>
                </div>
                <div className="cfc-action">
                  <span>Start Investing →</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SIP BUILDER & HOLDINGS STATUS */}
        <div className="fund-side-panel">
          {selectedFund ? (
            <div className="sip-builder-card card animate-fade-in">
              <h3>Invest in Fund</h3>
              <span className="selected-fund-lbl">{selectedFund.name}</span>
              
              <div className="trade-tabs">
                <button
                  className={`trade-tab-btn buy ${investType === "SIP" ? "active" : ""}`}
                  onClick={() => setInvestType("SIP")}
                >
                  Monthly SIP
                </button>
                <button
                  className={`trade-tab-btn buy ${investType === "LUMPSUM" ? "active" : ""}`}
                  onClick={() => setInvestType("LUMPSUM")}
                >
                  One-time Lumpsum
                </button>
              </div>

              <form onSubmit={handleInvest} className="sip-form">
                <div className="trade-form-row">
                  <label>Investment Amount (₹)</label>
                  <input
                    type="number"
                    min={investType === "SIP" ? "500" : "1000"}
                    step="100"
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    required
                  />
                  <span className="input-tip">
                    {investType === "SIP" ? "Min SIP amount: ₹500" : "Min Lumpsum amount: ₹1,000"}
                  </span>
                </div>

                {investType === "SIP" && (
                  <div className="trade-form-row">
                    <label>Preferred SIP Date (Monthly)</label>
                    <select value={sipDate} onChange={(e) => setSipDate(e.target.value)}>
                      {[1, 5, 10, 15, 20, 25, 28].map(day => (
                        <option key={day} value={day}>Every {day}th of the month</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="trade-form-pricing" style={{ marginTop: 20 }}>
                  <div className="pricing-row">
                    <span>Buying Power Available</span>
                    <span>{formatCurrency(wallet)}</span>
                  </div>
                  <div className="pricing-row total">
                    <span>Order Amount</span>
                    <span style={{ color: "#00b386" }}>{formatCurrency(amount)}</span>
                  </div>
                </div>

                <button type="submit" className="btn-trade-execute buy" style={{ marginTop: 16 }}>
                  Confirm {investType === "SIP" ? "SIP Set Up" : "Lumpsum Payment"}
                </button>
              </form>
            </div>
          ) : (
            <div className="trade-placeholder card">
              <span className="ph-icon">💼</span>
              <h3>SIP / Lumpsum Builder</h3>
              <p>Select a direct mutual fund from the catalog to build a recurring Systematic Investment Plan (SIP) or execute a one-time lump sum order.</p>
            </div>
          )}

          {/* MY MUTUAL FUND PORTFOLIO */}
          <div className="mf-portfolio-card card animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <h3>My Mutual Fund Holdings</h3>
            {funds.length === 0 ? (
              <div className="empty-state">
                <p>No active mutual fund investments.</p>
              </div>
            ) : (
              <div className="mf-holdings-list">
                {funds.map((f) => {
                  const gain = f.currentValue - f.invested;
                  const gainPercent = (gain / f.invested) * 100;
                  return (
                    <div key={f.name} className="mf-holding-row">
                      <div className="mfh-header">
                        <div>
                          <h5>{f.name.split(" ")[0]} {f.name.split(" ")[1]}</h5>
                          <span className="mfh-type">{f.type === "SIP" ? `Monthly SIP (₹${f.amount})` : "Lumpsum"}</span>
                        </div>
                        <button className="btn-redeem" onClick={() => handleRedeem(f.name)}>Redeem</button>
                      </div>
                      <div className="mfh-body">
                        <div>
                          <span className="mfh-lbl">Invested</span>
                          <span className="mfh-val">{formatCurrency(f.invested)}</span>
                        </div>
                        <div>
                          <span className="mfh-lbl">Current</span>
                          <span className="mfh-val" style={{ color: "#0a1628", fontWeight: "700" }}>
                            {formatCurrency(f.currentValue)}
                          </span>
                        </div>
                        <div>
                          <span className="mfh-lbl">Returns</span>
                          <span className={`mfh-val ${gain >= 0 ? "up" : "dn"}`}>
                            {gain >= 0 ? "+" : ""}{gainPercent.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
