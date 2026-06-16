import { useState } from "react";

export default function MultiAssetChart({ stocks, indexValues }) {
  // Config state
  const [visibleAssets, setVisibleAssets] = useState({
    RELIANCE: true,
    TCS: false,
    BTC: true,
    ETH: false,
    GOVT_BOND: true,
    CORP_BOND: false
  });

  const [chartTypes, setChartTypes] = useState({
    RELIANCE: "line",
    TCS: "line",
    BTC: "line",
    ETH: "line",
    GOVT_BOND: "line",
    CORP_BOND: "line"
  });

  const [hoverIndex, setHoverIndex] = useState(null);

  // Hardcoded initial prices for normalization
  const basePrices = {
    RELIANCE: 2847.50,
    TCS: 3521.80,
    BTC: 5850000.00,
    ETH: 315000.00,
    GOVT_BOND: 100.50,
    CORP_BOND: 148.20
  };

  // Helper to fetch live rate of an asset
  const getLivePrice = (symbol) => {
    // Check if it's a crypto/bond in our live stocks list
    const live = stocks.find(s => s.symbol === symbol);
    if (live) return live.price;
    
    // Check default index mappings
    if (symbol === "BTC") return indexValues.btc || basePrices.BTC;
    if (symbol === "ETH") return indexValues.eth || basePrices.ETH;
    if (symbol === "GOVT_BOND") return indexValues.govt_bond || basePrices.GOVT_BOND;
    if (symbol === "CORP_BOND") return indexValues.corp_bond || basePrices.CORP_BOND;

    return basePrices[symbol];
  };

  // Generate historical data points of normalized returns (%)
  // Normalization formula: ((Price - Base) / Base) * 100
  const getAssetDataPoints = (symbol) => {
    const base = basePrices[symbol];
    const livePrice = getLivePrice(symbol);
    const randomSeed = symbol.charCodeAt(0) + symbol.charCodeAt(1);

    const count = 12;
    let data = [];
    
    for (let i = 0; i < count; i++) {
      // Wavy historical trend
      const wave = Math.sin((i + randomSeed) * 0.4) * 0.025 + (i / count) * 0.03;
      const priceAtT = base * (1 + wave);
      
      // Calculate normalized return (%)
      const returnPercent = ((priceAtT - base) / base) * 100;
      data.push(returnPercent);
    }

    // Replace final point with live price return percentage
    const liveReturnPercent = ((livePrice - base) / base) * 100;
    data[data.length - 1] = liveReturnPercent;

    return data;
  };

  // Setup datasets for all visible assets
  const datasets = {};
  Object.keys(visibleAssets).forEach(asset => {
    if (visibleAssets[asset]) {
      datasets[asset] = getAssetDataPoints(asset);
    }
  });

  // Calculate global Y min and max across all active datasets to scale the chart
  let allValues = [];
  Object.values(datasets).forEach(arr => {
    allValues = [...allValues, ...arr];
  });

  const minVal = allValues.length > 0 ? Math.min(...allValues) * 1.15 - 1 : -5;
  const maxVal = allValues.length > 0 ? Math.max(...allValues) * 1.15 + 1 : 5;
  const valRange = maxVal - minVal || 1;

  // Chart coordinates sizing
  const width = 600;
  const height = 240;
  const padding = 30;
  const gw = width - padding * 2;
  const gh = height - padding * 2;

  const getCoordinates = (val, idx) => {
    const x = padding + (idx / 11) * gw;
    const y = height - padding - ((val - minVal) / valRange) * gh;
    return { x, y };
  };

  // Colors mapping for assets
  const colors = {
    RELIANCE: "#00b386",  // Green
    TCS: "#00e09a",       // Teal
    BTC: "#f5a623",       // Gold/Orange
    ETH: "#8b5cf6",       // Purple
    GOVT_BOND: "#3b82f6", // Blue
    CORP_BOND: "#ec4899"  // Pink
  };

  // Human readable labels
  const labelMap = {
    RELIANCE: "Reliance (Stock)",
    TCS: "TCS (Stock)",
    BTC: "Bitcoin (Crypto)",
    ETH: "Ethereum (Crypto)",
    GOVT_BOND: "Govt Bonds",
    CORP_BOND: "Corp Bonds"
  };

  const handleCheckboxChange = (asset) => {
    setVisibleAssets(prev => ({ ...prev, [asset]: !prev[asset] }));
  };

  const handleChartTypeChange = (asset, type) => {
    setChartTypes(prev => ({ ...prev, [asset]: type }));
  };

  return (
    <div className="multi-asset-chart-container">
      <div className="analytics-header animate-fade-in" style={{ marginBottom: 20 }}>
        <h1>Multi-Asset Correlation Tool</h1>
        <p className="subtitle">Overlay and compare historical and live normalized percentage returns across stocks, bonds, and crypto.</p>
      </div>

      <div className="multi-asset-layout">
        {/* CHART CONTROLS SIDE PANEL */}
        <div className="asset-selectors card animate-fade-in">
          <h3>Assets Portfolio</h3>
          <div className="selectors-list" style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 14 }}>
            {Object.keys(visibleAssets).map(asset => (
              <div key={asset} className="asset-sel-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", fontWeight: "600" }}>
                  <input
                    type="checkbox"
                    checked={visibleAssets[asset]}
                    onChange={() => handleCheckboxChange(asset)}
                    style={{ accentColor: colors[asset] }}
                  />
                  <span style={{ borderLeft: `3px solid ${colors[asset]}`, paddingLeft: 6 }}>
                    {labelMap[asset]}
                  </span>
                </label>
                
                {visibleAssets[asset] && (
                  <select
                    value={chartTypes[asset]}
                    onChange={(e) => handleChartTypeChange(asset, e.target.value)}
                    style={{ padding: "3px 6px", borderRadius: 6, border: "1px solid #ddd", fontSize: 11, fontFamily: "inherit" }}
                  >
                    <option value="line">Line</option>
                    <option value="bar">Bar</option>
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* COMPARATIVE SVG CHART */}
        <div className="asset-chart-display card animate-fade-in" style={{ animationDelay: "0.05s" }}>
          <div className="card-header">
            <h3>Normalized Returns Comparison</h3>
            <span className="badge-live">Base: 0% at Start</span>
          </div>

          <div className="svg-chart-container" style={{ minHeight: 240 }}>
            {Object.keys(datasets).length === 0 ? (
              <div className="empty-state" style={{ height: 240 }}>
                <span className="empty-icon">📊</span>
                <p>Please select at least one asset from the selectors panel to display comparative performance charts.</p>
              </div>
            ) : (
              <svg viewBox={`0 0 ${width} ${height}`} className="svg-chart">
                {/* Horizontal Grid lines */}
                <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#1e2d42" strokeWidth="0.5" strokeDasharray="3,3" />
                <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#1e2d42" strokeWidth="0.5" />
                <text x={padding - 5} y={height / 2 + 4} textAnchor="end" fill="#6b8499" fontSize="8">0%</text>
                
                <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#1e2d42" strokeWidth="0.5" strokeDasharray="3,3" />

                {/* Plot each asset dataset */}
                {Object.keys(datasets).map(asset => {
                  const arr = datasets[asset];
                  const points = arr.map((val, idx) => getCoordinates(val, idx));
                  const strokeColor = colors[asset];
                  const chartType = chartTypes[asset];

                  if (chartType === "line") {
                    const pointsString = points.map(p => `${p.x},${p.y}`).join(" ");
                    return (
                      <g key={asset}>
                        <polyline
                          points={pointsString}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {/* Interactive hover circle indicators */}
                        {hoverIndex !== null && points[hoverIndex] && (
                          <circle
                            cx={points[hoverIndex].x}
                            cy={points[hoverIndex].y}
                            r={4}
                            fill="#fff"
                            stroke={strokeColor}
                            strokeWidth="2.5"
                          />
                        )}
                      </g>
                    );
                  } else { // BAR CHART REPRESENTATION
                    const barW = Math.max(3, (gw / 12) * 0.35);
                    const zeroY = getCoordinates(0, 0).y;
                    return (
                      <g key={asset}>
                        {points.map((p, idx) => {
                          const isUp = p.y <= zeroY;
                          const barH = Math.max(1.5, Math.abs(zeroY - p.y));
                          const yTop = isUp ? p.y : zeroY;
                          
                          // Slight X offset per asset to overlay bars nicely next to each other
                          const assetKeys = Object.keys(datasets);
                          const assetOffset = (assetKeys.indexOf(asset) - assetKeys.length / 2) * (barW * 0.8);
                          
                          return (
                            <rect
                              key={idx}
                              x={p.x - barW / 2 + assetOffset}
                              y={yTop}
                              width={barW}
                              height={barH}
                              fill={strokeColor}
                              opacity="0.8"
                              rx="1.5"
                            />
                          );
                        })}
                      </g>
                    );
                  }
                })}

                {/* Hover Listener Columns */}
                {Array.from({ length: 12 }).map((_, idx) => {
                  const x = padding + (idx / 11) * gw;
                  return (
                    <g key={idx}>
                      <line
                        x1={x}
                        y1={padding}
                        x2={x}
                        y2={height - padding}
                        stroke={hoverIndex === idx ? "#00b386" : "transparent"}
                        strokeWidth={hoverIndex === idx ? "1" : "15"}
                        strokeDasharray="2,2"
                        onMouseEnter={() => setHoverIndex(idx)}
                        onMouseLeave={() => setHoverIndex(null)}
                        style={{ cursor: "crosshair" }}
                      />
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Hover Tooltip Details */}
            {hoverIndex !== null && Object.keys(datasets).length > 0 && (
              <div
                className="chart-tooltip multi-tooltip"
                style={{
                  position: "absolute",
                  left: `${( (padding + (hoverIndex / 11) * gw) / width) * 100}%`,
                  top: "10px",
                  transform: "translateX(-50%)",
                  background: "rgba(10, 22, 40, 0.95)",
                  border: "1px solid #1e2d42",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  zIndex: 100,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)"
                }}
              >
                <div style={{ fontSize: 10, color: "#6b8499", marginBottom: 6, textAlign: "center", fontWeight: "700" }}>
                  Timeline node {hoverIndex + 1} returns:
                </div>
                {Object.keys(datasets).map(asset => {
                  const val = datasets[asset][hoverIndex];
                  return (
                    <div key={asset} style={{ display: "flex", gap: 14, justifyContent: "space-between", fontSize: 11, color: "#fff", marginBottom: 3 }}>
                      <span style={{ borderLeft: `3px solid ${colors[asset]}`, paddingLeft: 6 }}>{asset}:</span>
                      <strong className={val >= 0 ? "up" : "dn"}>
                        {val >= 0 ? "+" : ""}{val.toFixed(2)}%
                      </strong>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Timeline labels */}
          <div className="chart-x-labels" style={{ marginTop: 6 }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="x-label">T-{12 - i}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
