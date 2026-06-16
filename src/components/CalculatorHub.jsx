import { useState } from "react";

export default function CalculatorHub() {
  const [activeTab, setActiveTab] = useState("SIP"); // SIP, LUMPSUM, BROKERAGE

  // SIP inputs
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(10);

  // Lumpsum inputs
  const [lumpPrincipal, setLumpPrincipal] = useState(50000);
  const [lumpRate, setLumpRate] = useState(12);
  const [lumpYears, setLumpYears] = useState(10);

  // Brokerage inputs
  const [brokerBuy, setBrokerBuy] = useState(1000);
  const [brokerSell, setBrokerSell] = useState(1100);
  const [brokerQty, setBrokerQty] = useState(100);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(val);
  };

  // SIP calculation formula
  // FV = P * [ ((1 + i)^n - 1) / i ] * (1 + i)
  const calculateSip = () => {
    const P = sipMonthly;
    const i = (sipRate / 12) / 100;
    const n = sipYears * 12;
    
    const invested = P * n;
    const total = i > 0
      ? P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i)
      : invested;
    const wealth = Math.max(0, total - invested);
    return { invested, wealth, total };
  };

  // Lumpsum calculation formula
  // FV = P * (1 + r)^t
  const calculateLumpsum = () => {
    const P = lumpPrincipal;
    const r = lumpRate / 100;
    const t = lumpYears;

    const invested = P;
    const total = P * Math.pow(1 + r, t);
    const wealth = Math.max(0, total - invested);
    return { invested, wealth, total };
  };

  // Brokerage calculation (Equity Delivery Mock in India)
  const calculateBrokerage = () => {
    const buyVal = brokerBuy * brokerQty;
    const sellVal = brokerSell * brokerQty;
    const totalTurnover = buyVal + sellVal;

    // Brokerage: 0.05% or 20 (whichever is lower) for buy and sell each
    const brokerageBuy = Math.min(20, buyVal * 0.0005);
    const brokerageSell = Math.min(20, sellVal * 0.0005);
    const brokerage = brokerageBuy + brokerageSell;

    // STT (Securities Transaction Tax): 0.1% on buy and sell
    const stt = totalTurnover * 0.001;

    // Exchange transaction charges: 0.00345% on turnover
    const exchangeChg = totalTurnover * 0.0000345;

    // GST: 18% of (Brokerage + Exchange charges)
    const gst = (brokerage + exchangeChg) * 0.18;

    // SEBI Turnover Fees: 0.0001% on turnover
    const sebi = totalTurnover * 0.000001;

    // Stamp duty: 0.015% on buy only
    const stamp = buyVal * 0.00015;

    const totalCharges = brokerage + stt + exchangeChg + gst + sebi + stamp;
    const grossProfit = sellVal - buyVal;
    const netProfit = grossProfit - totalCharges;

    // Breakeven price calculation
    const breakeven = brokerBuy + (totalCharges / brokerQty);

    return {
      turnover: totalTurnover,
      brokerage,
      stt,
      exchangeChg,
      gst,
      sebi,
      stamp,
      totalCharges,
      netProfit,
      breakeven
    };
  };

  const drawDonutChart = (invested, wealth) => {
    const total = invested + wealth;
    if (total === 0) return null;

    const invPercent = (invested / total) * 100;
    const wealthPercent = (wealth / total) * 100;

    // SVG parameters
    const r = 50;
    const circ = 2 * Math.PI * r;
    const invDash = (invPercent / 100) * circ;
    const wealthDash = circ - invDash;

    return (
      <div className="donut-chart-container">
        <svg width="180" height="180" viewBox="0 0 120 120" className="donut-chart">
          {/* Wealth arc */}
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="transparent"
            stroke="#00b386"
            strokeWidth="12"
          />
          {/* Invested arc */}
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="transparent"
            stroke="#1a2e44"
            strokeWidth="12"
            strokeDasharray={`${invDash} ${wealthDash}`}
            strokeDashoffset={circ / 4} // Start at top
          />
          <circle cx="60" cy="60" r="38" fill="#fff" />
          <text x="60" y="63" textAnchor="middle" className="donut-center-text" fill="#0a1628">
            {wealthPercent.toFixed(0)}% Profit
          </text>
        </svg>

        <div className="donut-legend">
          <div className="legend-item">
            <span className="dot invested" />
            <span>Invested ({invPercent.toFixed(0)}%)</span>
          </div>
          <div className="legend-item">
            <span className="dot wealth" />
            <span>Est. Returns ({wealthPercent.toFixed(0)}%)</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="calculators-container">
      <div className="calculators-header animate-fade-in">
        <h1>Financial Calculators</h1>
        <p className="subtitle">Plan your future investments or calculate detailed transaction margins and brokerage fees.</p>
      </div>

      {/* TABS SELECTOR */}
      <div className="calc-tabs animate-fade-in">
        <button className={`calc-tab-btn ${activeTab === "SIP" ? "active" : ""}`} onClick={() => setActiveTab("SIP")}>SIP Calculator</button>
        <button className={`calc-tab-btn ${activeTab === "LUMPSUM" ? "active" : ""}`} onClick={() => setActiveTab("LUMPSUM")}>Lumpsum Calculator</button>
        <button className={`calc-tab-btn ${activeTab === "BROKERAGE" ? "active" : ""}`} onClick={() => setActiveTab("BROKERAGE")}>Brokerage Calculator</button>
      </div>

      <div className="calculator-body">
        {/* SIP VIEW */}
        {activeTab === "SIP" && (
          <div className="calc-layout card animate-fade-in">
            <div className="calc-sliders">
              <div className="slider-group">
                <div className="slider-header">
                  <span>Monthly Investment</span>
                  <span className="slider-value">{formatCurrency(sipMonthly)}</span>
                </div>
                <input
                  type="range"
                  min="500"
                  max="100000"
                  step="500"
                  value={sipMonthly}
                  onChange={(e) => setSipMonthly(parseInt(e.target.value))}
                />
              </div>

              <div className="slider-group">
                <div className="slider-header">
                  <span>Expected Return Rate (p.a.)</span>
                  <span className="slider-value">{sipRate}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  value={sipRate}
                  onChange={(e) => setSipRate(parseFloat(e.target.value))}
                />
              </div>

              <div className="slider-group">
                <div className="slider-header">
                  <span>Time Period</span>
                  <span className="slider-value">{sipYears} Years</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="40"
                  step="1"
                  value={sipYears}
                  onChange={(e) => setSipYears(parseInt(e.target.value))}
                />
              </div>

              {(() => {
                const res = calculateSip();
                return (
                  <div className="calc-readouts">
                    <div className="readout-box">
                      <span className="ro-lbl">Invested Amount</span>
                      <span className="ro-val">{formatCurrency(res.invested)}</span>
                    </div>
                    <div className="readout-box">
                      <span className="ro-lbl">Est. Returns</span>
                      <span className="ro-val font-green">{formatCurrency(res.wealth)}</span>
                    </div>
                    <div className="readout-box total">
                      <span className="ro-lbl">Total Value</span>
                      <span className="ro-val">{formatCurrency(res.total)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* CHART */}
            {(() => {
              const res = calculateSip();
              return drawDonutChart(res.invested, res.wealth);
            })()}
          </div>
        )}

        {/* LUMPSUM VIEW */}
        {activeTab === "LUMPSUM" && (
          <div className="calc-layout card animate-fade-in">
            <div className="calc-sliders">
              <div className="slider-group">
                <div className="slider-header">
                  <span>Total Investment</span>
                  <span className="slider-value">{formatCurrency(lumpPrincipal)}</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="1000000"
                  step="1000"
                  value={lumpPrincipal}
                  onChange={(e) => setLumpPrincipal(parseInt(e.target.value))}
                />
              </div>

              <div className="slider-group">
                <div className="slider-header">
                  <span>Expected Return Rate (p.a.)</span>
                  <span className="slider-value">{lumpRate}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  value={lumpRate}
                  onChange={(e) => setLumpRate(parseFloat(e.target.value))}
                />
              </div>

              <div className="slider-group">
                <div className="slider-header">
                  <span>Time Period</span>
                  <span className="slider-value">{lumpYears} Years</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="40"
                  step="1"
                  value={lumpYears}
                  onChange={(e) => setLumpYears(parseInt(e.target.value))}
                />
              </div>

              {(() => {
                const res = calculateLumpsum();
                return (
                  <div className="calc-readouts">
                    <div className="readout-box">
                      <span className="ro-lbl">Invested Amount</span>
                      <span className="ro-val">{formatCurrency(res.invested)}</span>
                    </div>
                    <div className="readout-box">
                      <span className="ro-lbl">Est. Returns</span>
                      <span className="ro-val font-green">{formatCurrency(res.wealth)}</span>
                    </div>
                    <div className="readout-box total">
                      <span className="ro-lbl">Total Value</span>
                      <span className="ro-val">{formatCurrency(res.total)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* CHART */}
            {(() => {
              const res = calculateLumpsum();
              return drawDonutChart(res.invested, res.wealth);
            })()}
          </div>
        )}

        {/* BROKERAGE VIEW */}
        {activeTab === "BROKERAGE" && (
          <div className="broker-layout card animate-fade-in">
            <div className="broker-inputs">
              <div className="form-group">
                <label>Buy Price (₹)</label>
                <input
                  type="number"
                  value={brokerBuy}
                  onChange={(e) => setBrokerBuy(Math.max(1, parseFloat(e.target.value) || 0))}
                />
              </div>
              <div className="form-group">
                <label>Sell Price (₹)</label>
                <input
                  type="number"
                  value={brokerSell}
                  onChange={(e) => setBrokerSell(Math.max(1, parseFloat(e.target.value) || 0))}
                />
              </div>
              <div className="form-group">
                <label>Quantity</label>
                <input
                  type="number"
                  value={brokerQty}
                  onChange={(e) => setBrokerQty(Math.max(1, parseInt(e.target.value) || 0))}
                />
              </div>

              {(() => {
                const r = calculateBrokerage();
                return (
                  <div className="broker-breakeven-box">
                    <span>Breakeven Price</span>
                    <h4>{formatCurrency(r.breakeven)}</h4>
                    <span className="b-tip">Stock needs to rise {((r.breakeven - brokerBuy) / brokerBuy * 100).toFixed(2)}% to cover charges.</span>
                  </div>
                );
              })()}
            </div>

            {/* CHARGES SHEET */}
            {(() => {
              const r = calculateBrokerage();
              return (
                <div className="broker-charges-sheet">
                  <h3>Charges Summary</h3>
                  <div className="charges-table">
                    <div className="c-row">
                      <span>Brokerage (Delivery)</span>
                      <span>{formatCurrency(r.brokerage)}</span>
                    </div>
                    <div className="c-row">
                      <span>STT (Securities Transaction Tax)</span>
                      <span>{formatCurrency(r.stt)}</span>
                    </div>
                    <div className="c-row">
                      <span>Exchange Transaction Charges</span>
                      <span>{formatCurrency(r.exchangeChg)}</span>
                    </div>
                    <div className="c-row">
                      <span>GST (18% of Brok + Exch)</span>
                      <span>{formatCurrency(r.gst)}</span>
                    </div>
                    <div className="c-row">
                      <span>SEBI Turnover Fees</span>
                      <span>{formatCurrency(r.sebi)}</span>
                    </div>
                    <div className="c-row">
                      <span>Stamp Duty</span>
                      <span>{formatCurrency(r.stamp)}</span>
                    </div>
                    <div className="c-row total">
                      <span>Total Taxes & Charges</span>
                      <span>{formatCurrency(r.totalCharges)}</span>
                    </div>
                    <div className="c-row net-pnl">
                      <span>Net Profit / Loss</span>
                      <span className={r.netProfit >= 0 ? "up" : "dn"} style={{ fontSize: 18, fontWeight: "800" }}>
                        {r.netProfit >= 0 ? "+" : ""}{formatCurrency(r.netProfit)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
