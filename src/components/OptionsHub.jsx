import { useState } from "react";

export default function OptionsHub({ indexValues, optionsPositions, wallet, onBuyOption, onSellOption }) {
  const [selectedIndex, setSelectedIndex] = useState("NIFTY"); // NIFTY or BANKNIFTY
  const [selectedStrike, setSelectedStrike] = useState(null);
  const [optionType, setOptionType] = useState("CALL"); // CALL (CE) or PUT (PE)
  const [lots, setLots] = useState(1);

  const formatCurrency = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(val);
  };

  const getSpotPrice = () => {
    return selectedIndex === "NIFTY" ? indexValues.nifty : indexValues.banknifty;
  };

  const getLotSize = () => {
    return selectedIndex === "NIFTY" ? 75 : 15;
  };

  // Generate Option strikes surrounding current spot
  const getStrikesList = () => {
    const spot = getSpotPrice();
    const interval = selectedIndex === "NIFTY" ? 50 : 100;
    const baseStrike = Math.round(spot / interval) * interval;
    
    let list = [];
    for (let i = -4; i <= 4; i++) {
      list.push(baseStrike + i * interval);
    }
    return list;
  };

  // Calculate option premiums based on strike and spot (Black-Scholes mock approximation)
  const getOptionPremium = (strike, type) => {
    const spot = getSpotPrice();
    const diff = spot - strike;
    
    // Intrinsic value
    const intrinsic = type === "CALL" ? Math.max(0, diff) : Math.max(0, -diff);
    
    // Time value mock
    const timeValue = Math.max(15, 120 - Math.abs(diff) * 0.4);
    
    return parseFloat((intrinsic + timeValue).toFixed(2));
  };

  // Mock Open Interest
  const getOptionOI = (strike, type) => {
    const seed = strike + (type === "CALL" ? 100 : 200);
    return Math.floor((Math.sin(seed * 0.1) * 40000) + 65000);
  };

  const handleTradeOption = (e) => {
    e.preventDefault();
    if (!selectedStrike) return;

    const premium = getOptionPremium(selectedStrike, optionType);
    const lotSize = getLotSize();
    const totalQty = lots * lotSize;
    const totalCost = totalQty * premium;

    if (totalCost > wallet) {
      alert("Insufficient buying power for this transaction!");
      return;
    }

    const description = `${selectedIndex} ${selectedStrike} ${optionType === "CALL" ? "CE" : "PE"}`;
    onBuyOption(description, totalQty, premium, totalCost, selectedIndex);
    alert(`Successfully bought ${lots} lots (${totalQty} units) of ${description} at premium ₹${premium}`);
  };

  const handleSquareOff = (posId, qty, currentPremium) => {
    const pos = optionsPositions.find(p => p.id === posId);
    if (!pos) return;

    const payout = qty * currentPremium;
    if (confirm(`Square off position in ${pos.description}?\nYou will receive approximately ${formatCurrency(payout)} credit.`)) {
      onSellOption(posId, qty, currentPremium, payout);
      alert(`Successfully squared off ${pos.description}. Position closed.`);
    }
  };



  return (
    <div className="optionshub-container">
      <div className="optionshub-header animate-fade-in">
        <h1>Futures & Options Terminal</h1>
        <p className="subtitle">High-speed options chain simulation. Track indexes and trade Call/Put options contracts.</p>
      </div>

      {/* INDICES STATS BAR */}
      <div className="index-stats-bar card animate-fade-in">
        <div className="is-item" onClick={() => { setSelectedIndex("NIFTY"); setSelectedStrike(null); }}>
          <span className={`is-lbl ${selectedIndex === "NIFTY" ? "active" : ""}`}>NIFTY 50</span>
          <span className="is-val">{indexValues.nifty.toFixed(2)}</span>
          <span className="is-chg up">+0.69%</span>
        </div>
        <div className="is-item" onClick={() => { setSelectedIndex("BANKNIFTY"); setSelectedStrike(null); }}>
          <span className={`is-lbl ${selectedIndex === "BANKNIFTY" ? "active" : ""}`}>BANKNIFTY</span>
          <span className="is-val">{indexValues.banknifty.toFixed(2)}</span>
          <span className="is-chg up">+1.02%</span>
        </div>
        <div className="is-item">
          <span className="is-lbl">SENSEX</span>
          <span className="is-val">{indexValues.sensex.toFixed(2)}</span>
          <span className="is-chg dn">-0.14%</span>
        </div>
      </div>

      <div className="optionshub-body">
        {/* OPTION CHAIN TABLE */}
        <div className="option-chain-panel card animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <div className="oc-header">
            <h3>Option Chain — {selectedIndex}</h3>
            <span>Spot Price: <strong>{getSpotPrice().toFixed(2)}</strong></span>
          </div>

          <div className="oc-table-wrap">
            <table className="oc-table">
              <thead>
                <tr>
                  <th colSpan="2" className="oc-section-header calls">CALL OPTIONS (CE)</th>
                  <th className="strike-header">STRIKE</th>
                  <th colSpan="2" className="oc-section-header puts">PUT OPTIONS (PE)</th>
                </tr>
                <tr>
                  <th>OI (Contracts)</th>
                  <th style={{ textAlign: "right" }}>LTP (Premium)</th>
                  <th style={{ textAlign: "center" }}>Price</th>
                  <th>LTP (Premium)</th>
                  <th style={{ textAlign: "right" }}>OI (Contracts)</th>
                </tr>
              </thead>
              <tbody>
                {getStrikesList().map((strike) => {
                  const callPremium = getOptionPremium(strike, "CALL");
                  const putPremium = getOptionPremium(strike, "PUT");
                  const callOI = getOptionOI(strike, "CALL");
                  const putOI = getOptionOI(strike, "PUT");

                  const isAtTheMoney = Math.abs(getSpotPrice() - strike) <= (selectedIndex === "NIFTY" ? 25 : 50);

                  return (
                    <tr
                      key={strike}
                      className={isAtTheMoney ? "atm-row" : ""}
                    >
                      <td className="oi-col">{callOI.toLocaleString()}</td>
                      <td
                        className="premium-col call"
                        onClick={() => {
                          setSelectedStrike(strike);
                          setOptionType("CALL");
                        }}
                      >
                        ₹{callPremium}
                      </td>
                      <td className="strike-val-col">{strike}</td>
                      <td
                        className="premium-col put"
                        onClick={() => {
                          setSelectedStrike(strike);
                          setOptionType("PUT");
                        }}
                      >
                        ₹{putPremium}
                      </td>
                      <td className="oi-col put">{putOI.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="oc-help-tip">
            💡 Click on any LTP (Premium) to populate the Options Order Window.
          </div>
        </div>

        {/* ACTIVE DERIVATIVES POSITIONS & TRADING SLATE */}
        <div className="option-side-panel">
          {selectedStrike ? (
            <div className="options-order-card card animate-fade-in">
              <h3>Order Window</h3>
              <div className="oc-details">
                <span className="oc-details-contract">{selectedIndex} {selectedStrike} {optionType === "CALL" ? "CE" : "PE"}</span>
                <span className="oc-details-premium">Premium: ₹{getOptionPremium(selectedStrike, optionType)}</span>
              </div>

              <form onSubmit={handleTradeOption} className="options-trade-form">
                <div className="trade-form-row">
                  <label>Lots (Multiplier: x{getLotSize()})</label>
                  <input
                    type="number"
                    min="1"
                    value={lots}
                    onChange={(e) => setLots(Math.max(1, parseInt(e.target.value) || 0))}
                    required
                  />
                  <span className="input-tip">Total Quantity: {lots * getLotSize()} units</span>
                </div>

                <div className="trade-form-pricing" style={{ marginTop: 16 }}>
                  <div className="pricing-row">
                    <span>Buying Power Available</span>
                    <span>{formatCurrency(wallet)}</span>
                  </div>
                  <div className="pricing-row total">
                    <span>Premium Value</span>
                    <span style={{ color: "#00b386" }}>
                      {formatCurrency(lots * getLotSize() * getOptionPremium(selectedStrike, optionType))}
                    </span>
                  </div>
                </div>

                <button type="submit" className="btn-trade-execute buy" style={{ marginTop: 12 }}>
                  Buy Option (Long Position)
                </button>
              </form>
            </div>
          ) : (
            <div className="trade-placeholder card">
              <span className="ph-icon">⚡</span>
              <h3>Options Order Panel</h3>
              <p>Select a strike call or put premium from the option chain to structure your mock options trade.</p>
            </div>
          )}

          {/* ACTIVE DERIVATIVES POSITIONS */}
          <div className="active-positions-card card animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <h3>Open Derivatives Positions</h3>
            {optionsPositions.length === 0 ? (
              <div className="empty-state">
                <p>No active F&O positions.</p>
              </div>
            ) : (
              <div className="positions-list">
                {optionsPositions.map((p) => {
                  const strikeNum = parseInt(p.description.split(" ")[1]);
                  const optionName = p.description.split(" ")[2];
                  const currentPremium = getOptionPremium(strikeNum, optionName === "CE" ? "CALL" : "PUT");
                  
                  const positionValue = p.quantity * currentPremium;
                  const positionCost = p.quantity * p.avgPremium;
                  const posPL = positionValue - positionCost;
                  const posPLPercent = (posPL / positionCost) * 100;

                  return (
                    <div key={p.id} className="position-row">
                      <div className="pos-header">
                        <div>
                          <h5>{p.description}</h5>
                          <span className="pos-qty">{p.quantity} Units (Avg: ₹{p.avgPremium})</span>
                        </div>
                        <button
                          className="btn-squareoff"
                          onClick={() => handleSquareOff(p.id, p.quantity, currentPremium)}
                        >
                          Exit
                        </button>
                      </div>
                      <div className="pos-body">
                        <div>
                          <span className="pos-lbl">Premium LTP</span>
                          <span className="pos-val">₹{currentPremium.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="pos-lbl">Value</span>
                          <span className="pos-val" style={{ color: "#0a1628" }}>{formatCurrency(positionValue)}</span>
                        </div>
                        <div>
                          <span className="pos-lbl">Unrealized P&L</span>
                          <span className={`pos-val ${posPL >= 0 ? "up" : "dn"}`} style={{ fontWeight: "700" }}>
                            {posPL >= 0 ? "+" : ""}{formatCurrency(posPL)} ({posPLPercent.toFixed(1)}%)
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
