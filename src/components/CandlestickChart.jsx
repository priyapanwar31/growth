import { useState } from "react";

export default function CandlestickChart({ stock, period = "1D" }) {
  const [hoverPattern, setHoverPattern] = useState(null);

  // Generate deterministic mock OHLC candles based on stock price and symbol
  const generateCandles = () => {
    const symbolCode = stock.symbol.charCodeAt(0) + stock.symbol.charCodeAt(1);
    let count = 15;
    if (period === "1W") count = 20;
    else if (period === "1M") count = 25;
    
    const basePrice = stock.price * 0.96;
    let candles = [];
    
    for (let i = 0; i < count; i++) {
      // Create a wavy trend
      const wave = Math.sin((i + symbolCode) * 0.6) * 0.03 + (i / count) * 0.04;
      const mid = basePrice * (1 + wave);
      
      // Determine body size and direction
      const randBody = Math.sin((i * symbolCode + 7) * 0.3); // pseudo-random direction
      const bodyPercent = 0.01 + Math.abs(Math.cos(i * 1.5)) * 0.015;
      
      let open = mid * (1 - (randBody >= 0 ? bodyPercent / 2 : -bodyPercent / 2));
      let close = mid * (1 + (randBody >= 0 ? bodyPercent / 2 : -bodyPercent / 2));
      
      // Doji simulation at specific nodes to guarantee pattern presence
      if (i === 4 || i === 11) {
        close = open + (open * 0.0005); // extremely thin body
      }
      
      // Hammer simulation
      if (i === 7) {
        const bodyRange = Math.abs(open - close);
        open = mid + bodyRange;
        close = mid;
        // high is very close to open/close, low is far below
      }

      const bodyMin = Math.min(open, close);
      const bodyMax = Math.max(open, close);
      
      // High/Low shadows
      const upperShadow = (i === 7) ? 0.001 : 0.012; // minimal upper wick for hammer
      const lowerShadow = (i === 7) ? 0.045 : 0.015; // long lower wick for hammer
      
      let high = bodyMax * (1 + (Math.abs(Math.sin(i * 9)) * upperShadow));
      let low = bodyMin * (1 - (Math.abs(Math.sin(i * 13)) * lowerShadow));
      
      // Engulfing simulation setup: make node 13 engulf node 12
      if (i === 12) {
        // Bearish setup
        open = mid * 1.01;
        close = mid * 1.025; // green candle
        high = close * 1.002;
        low = open * 0.998;
      }
      if (i === 13) {
        // Bullish engulfing: large red body fully covering green
        open = mid * 1.03;
        close = mid * 1.005; // red candle
        high = open * 1.002;
        low = close * 0.995;
      }

      candles.push({
        index: i,
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        isGreen: close >= open
      });
    }
    
    // Sync last candle close with the live stock price
    const lastIndex = count - 1;
    const prevClose = candles[lastIndex - 1].close;
    candles[lastIndex] = {
      index: lastIndex,
      open: prevClose,
      close: stock.price,
      high: Math.max(prevClose, stock.price) * 1.005,
      low: Math.min(prevClose, stock.price) * 0.995,
      isGreen: stock.price >= prevClose
    };
    
    return candles;
  };

  const candles = generateCandles();

  // Pattern scanner helper
  const scanPatterns = () => {
    let patterns = [];
    
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      const range = c.high - c.low || 1;
      const body = Math.abs(c.close - c.open);
      
      // 1. DOJI check
      if (body / range < 0.08) {
        patterns.push({
          index: i,
          name: "Doji Reversal",
          type: "DOJI",
          desc: "Indicates market equilibrium and indecision. When found in uptrends or downtrends, it often marks a potential pivot or trend reversal."
        });
        continue;
      }
      
      // 2. HAMMER check
      const bodyMin = Math.min(c.open, c.close);
      const bodyMax = Math.max(c.open, c.close);
      const lowerWick = bodyMin - c.low;
      const upperWick = c.high - bodyMax;
      
      if (lowerWick > 2.2 * body && upperWick < 0.25 * range) {
        patterns.push({
          index: i,
          name: "Hammer Candlestick",
          type: "HAMMER",
          desc: "A bullish reversal signal. The long lower shadow suggests sellers pushed prices down, but buyers surged back to drive closing rates near the daily highs."
        });
        continue;
      }
      
      // 3. ENGULFING check (requires comparing with previous candle)
      if (i > 0) {
        const prev = candles[i - 1];
        
        // Bullish Engulfing
        if (c.close > c.open && prev.close < prev.open) { // Green engulfing Red
          if (c.open < prev.close && c.close > prev.open) {
            patterns.push({
              index: i,
              name: "Bullish Engulfing",
              type: "ENGULFING_BULL",
              desc: "A strong multi-candle reversal alert. A large green body completely envelops the body of the previous red day, indicating a sudden surge in buying momentum."
            });
            continue;
          }
        }
        
        // Bearish Engulfing
        if (c.close < c.open && prev.close > prev.open) { // Red engulfing Green
          if (c.open > prev.close && c.close < prev.open) {
            patterns.push({
              index: i,
              name: "Bearish Engulfing",
              type: "ENGULFING_BEAR",
              desc: "A strong downward reversal alert. A large red candle body completely swallows the body of the previous green day, signaling that sellers have reclaimed full control."
            });
            continue;
          }
        }
      }
    }
    
    return patterns;
  };

  const detectedPatterns = scanPatterns();

  // SVG dimensions
  const width = 500;
  const height = 180;
  const padding = 20;
  const gw = width - padding * 2;
  const gh = height - padding * 2.5;

  const minVal = Math.min(...candles.map(c => c.low)) * 0.998;
  const maxVal = Math.max(...candles.map(c => c.high)) * 1.002;
  const valRange = maxVal - minVal || 1;

  // Plotting nodes coordinates helper
  const getCoordinates = (val, idx) => {
    const x = padding + (idx / (candles.length - 1)) * gw;
    const y = height - padding * 1.5 - ((val - minVal) / valRange) * gh;
    return { x, y };
  };

  const candleWidth = Math.max(3, (gw / candles.length) * 0.6);

  return (
    <div className="candlestick-chart-wrap" style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="svg-candlestick">
        {/* Grid lines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#1e2d42" strokeWidth="0.5" strokeDasharray="3,3" />
        <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="#1e2d42" strokeWidth="0.5" strokeDasharray="3,3" />
        <line x1={padding} y1={height - padding * 1.5} x2={width - padding} y2={height - padding * 1.5} stroke="#1e2d42" strokeWidth="0.5" />

        {/* Candles render */}
        {candles.map((c) => {
          const highPt = getCoordinates(c.high, c.index);
          const lowPt = getCoordinates(c.low, c.index);
          const openPt = getCoordinates(c.open, c.index);
          const closePt = getCoordinates(c.close, c.index);
          
          const yTop = Math.min(openPt.y, closePt.y);
          const yBottom = Math.max(openPt.y, closePt.y);
          const bodyHeight = Math.max(1.5, yBottom - yTop);

          const candleColor = c.isGreen ? "#00e09a" : "#ff6b6b";

          // Check if there is a pattern on this index
          const pattern = detectedPatterns.find(p => p.index === c.index);

          return (
            <g key={c.index}>
              {/* Shadow/Wick Line */}
              <line
                x1={highPt.x}
                y1={highPt.y}
                x2={lowPt.x}
                y2={lowPt.y}
                stroke={candleColor}
                strokeWidth="1.5"
              />
              {/* Body Rectangle */}
              <rect
                x={openPt.x - candleWidth / 2}
                y={yTop}
                width={candleWidth}
                height={bodyHeight}
                fill={c.isGreen ? "transparent" : candleColor}
                stroke={candleColor}
                strokeWidth="1.5"
              />
              
              {/* Pattern Markers (Highlights) */}
              {pattern && (
                <g>
                  {/* Highlight marker ring */}
                  <circle
                    cx={highPt.x}
                    cy={c.isGreen ? lowPt.y + 12 : highPt.y - 12}
                    r={6}
                    fill={pattern.type.includes("BULL") || pattern.type === "HAMMER" ? "rgba(0,224,154,0.15)" : "rgba(255,107,107,0.15)"}
                    stroke={pattern.type.includes("BULL") || pattern.type === "HAMMER" ? "#00e09a" : "#ff6b6b"}
                    strokeWidth="1"
                    style={{ cursor: "help" }}
                    onMouseEnter={() => setHoverPattern({ ...pattern, x: highPt.x, y: c.isGreen ? lowPt.y + 12 : highPt.y - 12 })}
                    onMouseLeave={() => setHoverPattern(null)}
                  />
                  {/* Pattern Code letter */}
                  <text
                    x={highPt.x}
                    y={c.isGreen ? lowPt.y + 15.5 : highPt.y - 8.5}
                    textAnchor="middle"
                    fill={pattern.type.includes("BULL") || pattern.type === "HAMMER" ? "#00e09a" : "#ff6b6b"}
                    fontSize="7"
                    fontWeight="800"
                    style={{ cursor: "help", pointerEvents: "none" }}
                  >
                    {pattern.type[0]}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Candlestick Pattern Detail Hover Tooltip */}
      {hoverPattern && (
        <div
          className="pattern-tooltip animate-fade-in"
          style={{
            position: "absolute",
            left: `${(hoverPattern.x / width) * 100}%`,
            top: `${(hoverPattern.y / height) * 100 - 64}%`,
            transform: "translateX(-50%)",
            zIndex: 100,
            background: "rgba(13, 27, 46, 0.95)",
            backdropFilter: "blur(12px)",
            border: `1px solid ${hoverPattern.type.includes("BULL") || hoverPattern.type === "HAMMER" ? "#00e09a" : "#ff6b6b"}`,
            color: "#fff",
            padding: "10px 14px",
            borderRadius: "10px",
            width: "220px",
            boxShadow: "0 8px 30px rgba(0,0,0,0.4)"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <span style={{ fontSize: 12 }}>🔍</span>
            <strong style={{ fontSize: 12, color: hoverPattern.type.includes("BULL") || hoverPattern.type === "HAMMER" ? "#00e09a" : "#ff6b6b" }}>
              {hoverPattern.name}
            </strong>
          </div>
          <p style={{ fontSize: 10, color: "#ccd9e8", lineHeight: 1.4, margin: 0 }}>
            {hoverPattern.desc}
          </p>
        </div>
      )}

      {/* Pattern Legend List */}
      <div className="pattern-legend-grid" style={{ display: "flex", gap: 14, justifyContent: "center", marginTop: 8 }}>
        <span style={{ fontSize: 10, color: "#6b8499" }}>Detected Candlestick Signals:</span>
        <span className="legend-p-badge bull">H: Hammer (Bullish)</span>
        <span className="legend-p-badge neutr">D: Doji (Indecision)</span>
        <span className="legend-p-badge bear">E: Engulfing (Reversal)</span>
      </div>
    </div>
  );
}
