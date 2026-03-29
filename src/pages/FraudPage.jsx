import { useState, useEffect, useRef, useCallback } from "react";
import { computeFraudScore, generateMockTransaction, MOCK_USERS } from "./utils/fraudDetection.js";

// ─── Utility helpers ──────────────────────────────────────────────────────────
const formatCPC = (n) => `${Number(n).toLocaleString("en-IN")} CPC`;
const shortAddr = (addr) => addr;
const timeStr = (ts) =>
  new Date(ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const categoryColor = {
  canteen: "#10b981", fee: "#6366f1", event: "#f59e0b",
  p2p: "#3b82f6", library: "#8b5cf6", hostel: "#ec4899",
};
const riskConfig = {
  low:      { bg: "#052e16", text: "#4ade80", border: "#166534", label: "SAFE"     },
  medium:   { bg: "#431407", text: "#fb923c", border: "#9a3412", label: "WATCH"    },
  high:     { bg: "#450a0a", text: "#f87171", border: "#991b1b", label: "HIGH RISK"},
  critical: { bg: "#3b0764", text: "#e879f9", border: "#7e22ce", label: "BLOCKED"  },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accent }) {
  return (
    <div style={{
      background: "#0f1117", border: `1px solid ${accent}33`,
      borderRadius: 12, padding: "16px 20px", flex: 1, minWidth: 120,
    }}>
      <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: accent, fontFamily: "'Space Mono', monospace" }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#4b5563", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function ScoreGauge({ score, risk }) {
  const cfg = riskConfig[risk] || riskConfig.low;
  const pct = score / 100;
  const r = 28, cx = 36, cy = 36;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ;
  const scoreColor = score >= 75 ? "#e879f9" : score >= 50 ? "#f87171" : score >= 25 ? "#fb923c" : "#4ade80";
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={72} height={72}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1f2937" strokeWidth={5} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={scoreColor} strokeWidth={5}
          strokeDasharray={`${dash} ${circ - dash}`}
          strokeDashoffset={circ * 0.25}
          strokeLinecap="round" style={{ transition: "stroke-dasharray 0.6s ease" }} />
        <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="central"
          style={{ fontSize: 13, fontWeight: 700, fontFamily: "'Space Mono', monospace", fill: scoreColor }}>
          {score}
        </text>
      </svg>
      <span style={{
        fontSize: 9, fontWeight: 700, letterSpacing: "0.1em",
        color: cfg.text, background: cfg.bg, border: `1px solid ${cfg.border}`,
        borderRadius: 4, padding: "2px 6px"
      }}>{cfg.label}</span>
    </div>
  );
}

function TxRow({ tx, isNew, onInspect }) {
  const cfg = riskConfig[tx.risk] || riskConfig.low;
  const catColor = categoryColor[tx.category] || "#6b7280";
  return (
    <div onClick={() => onInspect(tx)} style={{
      display: "grid", gridTemplateColumns: "80px 1fr 1fr 110px 90px 90px",
      alignItems: "center", gap: 12, padding: "10px 16px",
      background: tx.blocked ? "#1a0a2e" : isNew ? "#0d1f0d" : "transparent",
      borderBottom: "1px solid #1f2937",
      borderLeft: tx.blocked ? "3px solid #9333ea" : tx.risk === "high" ? "3px solid #dc2626" : "3px solid transparent",
      cursor: "pointer", transition: "background 0.3s",
      animation: isNew ? "slideIn 0.4s ease" : "none",
    }}>
      <span style={{ fontFamily: "'Space Mono', monospace", fontSize: 11, color: "#4b5563" }}>
        #{String(tx.id).padStart(5, "0")}
      </span>
      <div>
        <div style={{ fontSize: 12, color: "#e5e7eb", fontWeight: 500 }}>{tx.fromName}</div>
        <div style={{ fontSize: 10, color: "#6b7280" }}>{tx.from}</div>
      </div>
      <div>
        <div style={{ fontSize: 12, color: "#e5e7eb", fontWeight: 500 }}>{tx.toName}</div>
        <div style={{ fontSize: 10, color: "#6b7280" }}>→ {tx.to}</div>
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#f9fafb", fontFamily: "'Space Mono', monospace" }}>
          {formatCPC(tx.amount)}
        </div>
        <div style={{ display: "inline-block", marginTop: 2, fontSize: 9, padding: "1px 6px", borderRadius: 4,
          background: catColor + "22", color: catColor, border: `1px solid ${catColor}44`, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          {tx.category}
        </div>
      </div>
      <div style={{ fontSize: 10, color: "#4b5563" }}>{timeStr(tx.timestamp)}</div>
      {tx.fraudScore !== null
        ? <ScoreGauge score={tx.fraudScore} risk={tx.risk} />
        : <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#6b7280", fontSize: 11 }}>
            <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%",
              background: "#6b7280", animation: "pulse 1s infinite" }} />
            Scanning...
          </div>
      }
    </div>
  );
}

function InspectModal({ tx, onClose }) {
  if (!tx) return null;
  const cfg = riskConfig[tx.risk] || riskConfig.low;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background: "#0f1117", border: `1px solid ${cfg.border}`,
        borderRadius: 16, padding: 28, width: 480, maxWidth: "90vw",
        boxShadow: `0 0 40px ${cfg.border}44`,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase" }}>Transaction Inspector</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#f9fafb", marginTop: 2, fontFamily: "'Space Mono', monospace" }}>
              #{String(tx.id).padStart(5, "0")}
            </div>
          </div>
          {tx.fraudScore !== null && <ScoreGauge score={tx.fraudScore} risk={tx.risk} />}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          {[
            ["From", tx.fromName], ["To", tx.toName],
            ["Amount", formatCPC(tx.amount)], ["Category", tx.category.toUpperCase()],
            ["Time", timeStr(tx.timestamp)], ["Status", tx.blocked ? "BLOCKED" : "PROCESSED"],
          ].map(([k, v]) => (
            <div key={k} style={{ background: "#1a1d27", borderRadius: 8, padding: "10px 14px" }}>
              <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 3 }}>{k}</div>
              <div style={{ fontSize: 13, color: "#e5e7eb", fontWeight: 500 }}>{v}</div>
            </div>
          ))}
        </div>

        {tx.reasons && tx.reasons.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
              AI Detection Signals
            </div>
            {tx.reasons.map((r, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6,
                background: "#1a0a0a", borderRadius: 8, padding: "8px 12px",
                border: "1px solid #991b1b33",
              }}>
                <span style={{ color: "#f87171", fontSize: 14, marginTop: 1 }}>⚠</span>
                <span style={{ fontSize: 12, color: "#fca5a5", lineHeight: 1.5 }}>{r}</span>
              </div>
            ))}
          </div>
        )}

        <button onClick={onClose} style={{
          width: "100%", padding: "10px", borderRadius: 8, border: `1px solid ${cfg.border}`,
          background: cfg.bg, color: cfg.text, fontSize: 13, fontWeight: 600, cursor: "pointer",
          letterSpacing: "0.05em",
        }}>Close Inspector</button>
      </div>
    </div>
  );
}

function AlertBanner({ tx, onDismiss }) {
  if (!tx) return null;
  return (
    <div style={{
      background: "#1a0533", border: "1px solid #9333ea", borderRadius: 10,
      padding: "12px 18px", marginBottom: 16,
      display: "flex", justifyContent: "space-between", alignItems: "center",
      animation: "slideIn 0.4s ease",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span style={{ fontSize: 20 }}>🚨</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#e879f9" }}>
            FRAUD BLOCKED — Transaction #{String(tx.id).padStart(5, "0")}
          </div>
          <div style={{ fontSize: 11, color: "#a855f7", marginTop: 2 }}>
            {tx.fromName} → {tx.toName} · {formatCPC(tx.amount)} · Score: {tx.fraudScore}/100
          </div>
          {tx.reasons[0] && <div style={{ fontSize: 11, color: "#7c3aed", marginTop: 2 }}>{tx.reasons[0]}</div>}
        </div>
      </div>
      <button onClick={onDismiss} style={{
        background: "transparent", border: "1px solid #7e22ce",
        borderRadius: 6, color: "#a855f7", padding: "4px 10px", cursor: "pointer", fontSize: 11,
      }}>Dismiss</button>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [newTxIds, setNewTxIds] = useState(new Set());
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(2500);
  const [inspecting, setInspecting] = useState(null);
  const [alert, setAlert] = useState(null);
  const [txCounter, setTxCounter] = useState(1);
  const [stats, setStats] = useState({ total: 0, flagged: 0, blocked: 0, safeVolume: 0 });
  const [filterRisk, setFilterRisk] = useState("all");
  const [anomalyRate, setAnomalyRate] = useState(20); // % chance of anomaly
  const txRef = useRef(transactions);
  txRef.current = transactions;
  const counterRef = useRef(txCounter);
  counterRef.current = txCounter;
  const intervalRef = useRef(null);

  const addTransaction = useCallback(() => {
    const forceAnomaly = Math.random() * 100 < anomalyRate;
    const raw = generateMockTransaction(counterRef.current, MOCK_USERS, forceAnomaly);
    const history = txRef.current.filter(t => t.from === raw.from);

    setTransactions(prev => [raw, ...prev.slice(0, 99)]);
    setNewTxIds(prev => new Set([...prev, raw.id]));
    setTxCounter(c => c + 1);

    // Simulate AI processing delay (200-800ms)
    const delay = 200 + Math.random() * 600;
    setTimeout(() => {
      const { score, reasons, risk } = computeFraudScore(raw, history);
      const blocked = score >= 75;

      setTransactions(prev =>
        prev.map(t => t.id === raw.id
          ? { ...t, fraudScore: score, reasons, risk, blocked, status: blocked ? "blocked" : "processed" }
          : t)
      );

      if (blocked) {
        const fullTx = { ...raw, fraudScore: score, reasons, risk, blocked: true };
        setAlert(fullTx);
      }

      setStats(prev => ({
        total: prev.total + 1,
        flagged: prev.flagged + (score >= 50 ? 1 : 0),
        blocked: prev.blocked + (blocked ? 1 : 0),
        safeVolume: prev.safeVolume + (!blocked ? raw.amount : 0),
      }));

      setTimeout(() => setNewTxIds(prev => {
        const next = new Set(prev); next.delete(raw.id); return next;
      }), 2000);
    }, delay);
  }, [anomalyRate]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(addTransaction, speed);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, speed, addTransaction]);

  const filteredTxns = filterRisk === "all"
    ? transactions
    : transactions.filter(t => t.risk === filterRisk || (filterRisk === "blocked" && t.blocked));

  return (
    <div style={{
      minHeight: "100vh", background: "#060810", color: "#f9fafb",
      fontFamily: "'Inter', sans-serif", padding: "24px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        @keyframes slideIn { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.3;} }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #0f1117; }
        ::-webkit-scrollbar-thumb { background: #374151; border-radius: 2px; }
        button:hover { opacity: 0.85; }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: "linear-gradient(135deg, #7c3aed, #3b82f6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18,
            }}>⛓</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.02em", color: "#f9fafb" }}>
                CampusChain <span style={{ color: "#7c3aed" }}>AI</span>
              </div>
              <div style={{ fontSize: 11, color: "#4b5563", letterSpacing: "0.05em" }}>
                FRAUD DETECTION · POLYGON MUMBAI TESTNET
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 8, height: 8, borderRadius: "50%",
            background: running ? "#4ade80" : "#6b7280",
            animation: running ? "pulse 1.5s infinite" : "none",
          }} />
          <span style={{ fontSize: 12, color: running ? "#4ade80" : "#6b7280" }}>
            {running ? "LIVE · AI SCANNING" : "PAUSED"}
          </span>
        </div>
      </div>

      {/* CampusCoin Economy Reference Panel */}
      <div style={{
        background: "#0a0d16", border: "1px solid #1e3a5f", borderRadius: 14,
        padding: "18px 20px", marginBottom: 20,
      }}>
        {/* Top row: CPC conversion + monthly allotment */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              background: "linear-gradient(135deg, #3b82f6, #7c3aed)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 800, fontSize: 14, color: "#fff", fontFamily: "'Space Mono', monospace",
            }}>₡</div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#93c5fd" }}>CampusCoin (CPC) Economy</div>
              <div style={{ fontSize: 11, color: "#4b5563" }}>1 CPC = ₹1 · Fixed peg · Admin-controlled supply</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            {[
              { label: "Monthly Allotment", value: "₹5,000", sub: "5,000 CPC / student" },
              { label: "Daily Allowance", value: "₹500",   sub: "500 CPC / day max" },
              { label: "Single Tx Cap",    value: "₹10,000", sub: "10,000 CPC (fees only)" },
            ].map(({ label, value, sub }) => (
              <div key={label} style={{ textAlign: "right" }}>
                <div style={{ fontSize: 10, color: "#4b5563", letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#3b82f6", fontFamily: "'Space Mono', monospace" }}>{value}</div>
                <div style={{ fontSize: 10, color: "#374151" }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Category limits table */}
        <div style={{ fontSize: 10, color: "#4b5563", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
          Per-Category Spending Limits & AI Thresholds
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
          {[
            { cat: "Canteen",     emoji: "🍽", color: "#10b981", avg: "₹80",   max: "₹300",   flag: ">₹200",   example: "Lunch, snacks, tea" },
            { cat: "Tuition Fee", emoji: "🎓", color: "#6366f1", avg: "₹2,000", max: "₹10,000", flag: ">₹6,000", example: "Semester, lab fees" },
            { cat: "Event",       emoji: "🎟", color: "#f59e0b", avg: "₹150",  max: "₹500",   flag: ">₹350",   example: "Fests, workshops" },
            { cat: "P2P",         emoji: "👤", color: "#3b82f6", avg: "₹200",  max: "₹1,000", flag: ">₹600",   example: "Student transfers" },
            { cat: "Library",     emoji: "📚", color: "#8b5cf6", avg: "₹50",   max: "₹200",   flag: ">₹150",   example: "Fine, printing, books" },
            { cat: "Hostel",      emoji: "🏠", color: "#ec4899", avg: "₹500",  max: "₹3,000", flag: ">₹1,800", example: "Rent, laundry, mess" },
          ].map(({ cat, emoji, color, avg, max, flag, example }) => (
            <div key={cat} style={{
              background: color + "0d", border: `1px solid ${color}33`,
              borderRadius: 10, padding: "10px 12px",
            }}>
              <div style={{ fontSize: 16, marginBottom: 4 }}>{emoji}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color, marginBottom: 6 }}>{cat}</div>
              <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 2 }}>Avg spend</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb", marginBottom: 4, fontFamily: "'Space Mono', monospace" }}>{avg}</div>
              <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 2 }}>Max allowed</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb", marginBottom: 6, fontFamily: "'Space Mono', monospace" }}>{max}</div>
              <div style={{
                fontSize: 9, padding: "3px 6px", borderRadius: 4,
                background: "#450a0a", color: "#f87171", border: "1px solid #991b1b33",
                letterSpacing: "0.04em", marginBottom: 6,
              }}>🚨 FLAG {flag}</div>
              <div style={{ fontSize: 9, color: "#4b5563", lineHeight: 1.4 }}>{example}</div>
            </div>
          ))}
        </div>

        {/* Score legend */}
        <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 10, color: "#4b5563", marginRight: 4 }}>AI SCORE:</span>
          {[
            { range: "0–24", label: "SAFE",      bg: "#052e16", color: "#4ade80", border: "#166534" },
            { range: "25–49", label: "WATCH",     bg: "#431407", color: "#fb923c", border: "#9a3412" },
            { range: "50–74", label: "HIGH RISK", bg: "#450a0a", color: "#f87171", border: "#991b1b" },
            { range: "75–100", label: "BLOCKED",  bg: "#3b0764", color: "#e879f9", border: "#7e22ce" },
          ].map(({ range, label, bg, color, border }) => (
            <div key={label} style={{
              display: "flex", alignItems: "center", gap: 6,
              background: bg, border: `1px solid ${border}`,
              borderRadius: 6, padding: "4px 10px",
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, color, fontFamily: "'Space Mono', monospace" }}>{range}</span>
              <span style={{ fontSize: 10, color, opacity: 0.7 }}>{label}</span>
            </div>
          ))}
          <span style={{ fontSize: 10, color: "#374151", marginLeft: 8 }}>
            Score ≥ 75 → Smart contract auto-reverses transaction on-chain
          </span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <StatCard label="Total Transactions" value={stats.total} sub="on-chain" accent="#3b82f6" />
        <StatCard label="Flagged (≥50)" value={stats.flagged} sub={`${stats.total ? Math.round(stats.flagged/stats.total*100) : 0}% of total`} accent="#f59e0b" />
        <StatCard label="Blocked (≥75)" value={stats.blocked} sub="auto-reversed" accent="#9333ea" />
        <StatCard label="Safe Volume" value={`${Math.round(stats.safeVolume / 1000)}K`} sub="CPC processed" accent="#10b981" />
      </div>

      {/* Alert banner */}
      {alert && <AlertBanner tx={alert} onDismiss={() => setAlert(null)} />}

      {/* Controls */}
      <div style={{
        background: "#0f1117", border: "1px solid #1f2937", borderRadius: 12,
        padding: "14px 18px", marginBottom: 16,
        display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center",
      }}>
        <button onClick={() => setRunning(r => !r)} style={{
          padding: "8px 20px", borderRadius: 8, border: "none",
          background: running ? "#7f1d1d" : "#14532d",
          color: running ? "#fca5a5" : "#86efac",
          fontWeight: 700, fontSize: 13, cursor: "pointer", letterSpacing: "0.05em",
        }}>
          {running ? "⏸ Pause Feed" : "▶ Start Live Feed"}
        </button>

        <button onClick={addTransaction} style={{
          padding: "8px 16px", borderRadius: 8,
          border: "1px solid #374151", background: "transparent",
          color: "#9ca3af", fontSize: 13, cursor: "pointer",
        }}>
          + Inject Transaction
        </button>

        <button onClick={() => { addTransaction(); }} style={{
          padding: "8px 16px", borderRadius: 8,
          border: "1px solid #7e22ce", background: "#1a0533",
          color: "#c084fc", fontSize: 13, cursor: "pointer", fontWeight: 600,
        }}
          onMouseDown={(e) => {
            const raw = generateMockTransaction(counterRef.current, MOCK_USERS, true);
            const { score, reasons, risk } = computeFraudScore({ ...raw, amount: raw.amount * 8 }, []);
            const full = { ...raw, amount: raw.amount * 8, fraudScore: Math.max(80, score), reasons, risk: "critical", blocked: true };
            setTransactions(prev => [full, ...prev.slice(0, 99)]);
            setTxCounter(c => c + 1);
            setAlert(full);
            setStats(prev => ({ ...prev, total: prev.total + 1, flagged: prev.flagged + 1, blocked: prev.blocked + 1 }));
          }}>
          🚨 Inject Fraud
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
          <span style={{ fontSize: 11, color: "#6b7280" }}>Speed</span>
          <input type="range" min={800} max={5000} step={200} value={speed}
            onChange={e => setSpeed(Number(e.target.value))}
            style={{ width: 90 }} />
          <span style={{ fontSize: 11, color: "#4b5563", fontFamily: "'Space Mono', monospace" }}>
            {(speed / 1000).toFixed(1)}s
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, color: "#6b7280" }}>Anomaly %</span>
          <input type="range" min={5} max={60} step={5} value={anomalyRate}
            onChange={e => setAnomalyRate(Number(e.target.value))}
            style={{ width: 80 }} />
          <span style={{ fontSize: 11, color: "#f59e0b", fontFamily: "'Space Mono', monospace" }}>{anomalyRate}%</span>
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {["all", "low", "medium", "high", "critical", "blocked"].map(f => (
          <button key={f} onClick={() => setFilterRisk(f)} style={{
            padding: "5px 12px", borderRadius: 6, fontSize: 11, cursor: "pointer", fontWeight: 600,
            textTransform: "uppercase", letterSpacing: "0.06em",
            border: filterRisk === f ? "1px solid #4b5563" : "1px solid #1f2937",
            background: filterRisk === f ? "#1f2937" : "transparent",
            color: filterRisk === f ? "#e5e7eb" : "#6b7280",
          }}>{f}</button>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 11, color: "#4b5563", alignSelf: "center" }}>
          {filteredTxns.length} transactions
        </span>
      </div>

      {/* Table */}
      <div style={{
        background: "#0f1117", border: "1px solid #1f2937", borderRadius: 12, overflow: "hidden",
      }}>
        {/* Table header */}
        <div style={{
          display: "grid", gridTemplateColumns: "80px 1fr 1fr 110px 90px 90px",
          gap: 12, padding: "10px 16px",
          background: "#080b12", borderBottom: "1px solid #1f2937",
          fontSize: 10, color: "#4b5563", letterSpacing: "0.08em", textTransform: "uppercase",
        }}>
          <span>TX ID</span><span>From</span><span>To</span>
          <span>Amount</span><span>Time</span><span>AI Score</span>
        </div>

        {/* Rows */}
        <div style={{ maxHeight: 480, overflowY: "auto" }}>
          {filteredTxns.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 0", color: "#374151" }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>⛓</div>
              <div style={{ fontSize: 13 }}>Press "Start Live Feed" to begin monitoring</div>
            </div>
          ) : (
            filteredTxns.map(tx => (
              <TxRow key={tx.id} tx={tx} isNew={newTxIds.has(tx.id)} onInspect={setInspecting} />
            ))
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ marginTop: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 11, color: "#374151" }}>
          AI Model: Isolation Forest + Velocity + Rule Engine · Smart Contract: CampusChain.sol
        </div>
        <div style={{ fontSize: 11, color: "#374151" }}>
          Polygon Mumbai Testnet · Chain ID: 80001
        </div>
      </div>

      {/* Inspect Modal */}
      <InspectModal tx={inspecting} onClose={() => setInspecting(null)} />
    </div>
  );
}
