import { useState } from "react";
import { MOCK_STUDENTS, RECENT_TXS, CATEGORY_META } from "../utils/constants.js";
import { Avatar, Badge, ScorePill, CategoryTag, GlowButton, ProgressBar, Card, SectionTitle } from "../components/UI.jsx";

// ── CHANGE 3: Monthly history per category ──────────────────────────────────
const MONTHLY_HISTORY = {
  canteen:    { jan: 2100, feb: 1980, mar: 960  },
  tuition:    { jan: 4000, feb: 0,    mar: 4000 },
  hostel:     { jan: 6000, feb: 6000, mar: 1500 },
  event:      { jan: 800,  feb: 450,  mar: 300  },
  xerox:      { jan: 220,  feb: 190,  mar: 80   },
  p2p:        { jan: 1200, feb: 870,  mar: 320  },
};

// ── CHANGE 1: Richer AI Spend Predictor data ────────────────────────────────
const PREDICTIONS = [
  {
    category: "canteen",
    daysLeft: 4,
    severity: "high",
    msg: "Reduce daily spend from ₹96 → ₹70 to last the month",
    tip: "Skip evening snacks 3x/week to save ~₹180",
    trend: "↑ 12% vs last month",
    forecast: "Budget depletes Mar 26 at current pace",
  },
  {
    category: "hostel",
    daysLeft: 14,
    severity: "good",
    msg: "Hostel budget on track",
    tip: "You're spending exactly as planned — great discipline!",
    trend: "→ Stable vs last month",
    forecast: "Projected surplus: ₹420 by month-end",
  },
  {
    category: "p2p",
    daysLeft: 22,
    severity: "good",
    msg: "P2P transfers within normal range",
    tip: "No unusual peer transfers detected",
    trend: "↓ 8% vs last month",
    forecast: "Projected surplus: ₹680 by month-end",
  },
  {
    category: "event",
    daysLeft: 6,
    severity: "medium",
    msg: "3 events upcoming — consider limiting discretionary spend",
    tip: "Pre-register for events to avoid last-minute overspend",
    trend: "↑ 33% vs last month",
    forecast: "Budget depletes Mar 29 if trend continues",
  },
];

export default function WalletPage() {
  const [selected, setSelected] = useState(0);
  // CHANGE 3: track which category card is expanded
  const [expandedCat, setExpandedCat] = useState(null);
  // CHANGE 1: track which prediction row is expanded
  const [expandedPred, setExpandedPred] = useState(null);

  const student = MOCK_STUDENTS[selected];
  const totalSpent = Object.values(student.spends).reduce((a, b) => a + b, 0);
  const totalLimit = 5000;

  // CHANGE 2: swap "library" key → "xerox" in spends for display
  const displaySpends = Object.fromEntries(
    Object.entries(student.spends).map(([k, v]) => [k === "library" ? "xerox" : k, v])
  );

  // CHANGE 2: merged CATEGORY_META override so "xerox" renders correctly
  const META_OVERRIDE = {
    xerox: { label: "Xerox", icon: "🖨️", color: "#a78bfa", monthly: 600, maxSingle: 200 },
  };
  const getMeta = (cat) => META_OVERRIDE[cat] || CATEGORY_META[cat] || CATEGORY_META["library"] || {};

  return (
    <div style={{ padding: "24px 28px 40px" }}>

      {/* Student selector */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 10, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
          Select student wallet
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {MOCK_STUDENTS.map((s, i) => (
            <button key={s.id} onClick={() => setSelected(i)} style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 14px", borderRadius: 10, cursor: "pointer",
              border: selected === i ? `1px solid ${s.color}` : "1px solid #1f2937",
              background: selected === i ? s.color + "22" : "#0f1117",
              fontFamily: "'Inter',sans-serif",
            }}>
              <div style={{
                width: 26, height: 26, borderRadius: "50%",
                background: s.color + "33", border: `1px solid ${s.color}66`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 10, fontWeight: 700, color: s.color,
              }}>{s.avatar}</div>
              <span style={{ fontSize: 12, fontWeight: 600, color: selected === i ? s.color : "#9ca3af" }}>
                {s.name.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>

        {/* Balance card */}
        <div style={{
          background: "linear-gradient(135deg,#0e0b1f,#080c18)",
          border: `1px solid ${student.color}44`,
          borderRadius: 16, padding: "22px 24px",
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", top: -30, right: -30, width: 160, height: 160, borderRadius: "50%", background: student.color, opacity: 0.06, filter: "blur(30px)" }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <Avatar initials={student.avatar} color={student.color} size={48} />
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em" }}>Student ID</div>
              <div style={{ fontSize: 12, fontFamily: "'Space Mono',monospace", color: "#9ca3af" }}>{student.id}</div>
            </div>
          </div>
          <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 4 }}>{student.name}</div>
          <div style={{ fontSize: 13, color: "#374151", marginBottom: 16 }}>{student.dept} · Year {student.year} · CGPA {student.cgpa}</div>
          <div style={{ fontSize: 11, color: "#4b5563", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Available balance</div>
          <div style={{ fontSize: 38, fontWeight: 900, fontFamily: "'Space Mono',monospace", color: student.color, lineHeight: 1 }}>
            {student.balance.toLocaleString()}
          </div>
          <div style={{ fontSize: 13, color: "#4b5563", marginTop: 4, marginBottom: 16 }}>CPC &nbsp;·&nbsp; = ₹{student.balance.toLocaleString()}</div>
          <div style={{ fontSize: 11, color: "#374151" }}>{student.address} &nbsp;·&nbsp; Polygon Mumbai</div>
          <div style={{ marginTop: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 11, color: "#6b7280" }}>Monthly used</span>
              <span style={{ fontSize: 11, color: "#9ca3af", fontFamily: "'Space Mono',monospace" }}>
                ₹{totalSpent.toLocaleString()} / ₹{totalLimit.toLocaleString()}
              </span>
            </div>
            <ProgressBar value={totalSpent} max={totalLimit} color={student.color} />
          </div>
        </div>

        {/* ── CHANGE 1: AI Spend Predictor — expandable rows ── */}
        <div style={{
          background: "#080c18", border: "1px solid #1e3a5f",
          borderRadius: 16, padding: "20px 22px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 18 }}>🔮</span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#93c5fd" }}>AI Spend Predictor</div>
              <div style={{ fontSize: 10, color: "#374151" }}>XGBoost model · Forecasts budget depletion</div>
            </div>
            <Badge color="#e879f9" bg="#3b0764" border="#7e22ce" style={{ marginLeft: "auto" }}>★ UNIQUE</Badge>
          </div>

          {PREDICTIONS.map((p, idx) => {
            const meta = getMeta(p.category);
            const color = p.severity === "high" ? "#ef4444" : p.severity === "medium" ? "#f59e0b" : "#10b981";
            const bg    = p.severity === "high" ? "#1a0a0a" : p.severity === "medium" ? "#1a1200" : "#0a1a0f";
            const isOpen = expandedPred === idx;

            return (
              <div
                key={p.category}
                onClick={() => setExpandedPred(isOpen ? null : idx)}
                style={{
                  background: bg,
                  border: `1px solid ${isOpen ? color + "55" : color + "22"}`,
                  borderRadius: 10, padding: "10px 12px", marginBottom: 8,
                  cursor: "pointer",
                  transition: "border-color 0.2s",
                }}
              >
                {/* Summary row — always visible */}
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 16 }}>{meta.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb" }}>{meta.label}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color, fontFamily: "'Space Mono',monospace" }}>
                          {p.severity === "good" ? "✓ On track" : `⚠ ${p.daysLeft} days left`}
                        </span>
                        <span style={{ fontSize: 10, color: "#4b5563" }}>{isOpen ? "▲" : "▼"}</span>
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>{p.msg}</div>
                  </div>
                </div>

                {/* Expanded detail — only when open */}
                {isOpen && (
                  <div style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTop: `1px solid ${color}22`,
                  }}>
                    {/* Trend + Forecast */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                      <div style={{ background: "#0a0f1a", borderRadius: 8, padding: "8px 10px" }}>
                        <div style={{ fontSize: 9, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>Trend</div>
                        <div style={{ fontSize: 12, fontWeight: 600, color }}>
                          {p.trend}
                        </div>
                      </div>
                      <div style={{ background: "#0a0f1a", borderRadius: 8, padding: "8px 10px" }}>
                        <div style={{ fontSize: 9, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>Forecast</div>
                        <div style={{ fontSize: 11, color: "#9ca3af" }}>{p.forecast}</div>
                      </div>
                    </div>

                    {/* AI Tip */}
                    <div style={{
                      background: "#0a0f1a",
                      border: `1px solid ${color}33`,
                      borderRadius: 8, padding: "8px 10px",
                      display: "flex", alignItems: "flex-start", gap: 8,
                    }}>
                      <span style={{ fontSize: 14 }}>💡</span>
                      <div>
                        <div style={{ fontSize: 9, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 2 }}>AI Tip</div>
                        <div style={{ fontSize: 11, color: "#d1d5db" }}>{p.tip}</div>
                      </div>
                    </div>

                    {/* Mini monthly bar chart for this category */}
                    {MONTHLY_HISTORY[p.category] && (() => {
                      const hist = MONTHLY_HISTORY[p.category];
                      const maxVal = Math.max(...Object.values(hist));
                      return (
                        <div style={{ marginTop: 10 }}>
                          <div style={{ fontSize: 9, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Monthly spend</div>
                          <div style={{ display: "flex", gap: 8, alignItems: "flex-end", height: 48 }}>
                            {[["Jan", hist.jan], ["Feb", hist.feb], ["Mar", hist.mar]].map(([label, val]) => (
                              <div key={label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                                <div style={{ fontSize: 9, color: "#6b7280", fontFamily: "'Space Mono',monospace" }}>
                                  ₹{(val/1000).toFixed(1)}k
                                </div>
                                <div style={{
                                  width: "100%",
                                  height: maxVal > 0 ? `${Math.round((val / maxVal) * 30)}px` : "4px",
                                  background: color, borderRadius: "3px 3px 0 0", minHeight: 4,
                                  opacity: label === "Mar" ? 1 : 0.5,
                                }} />
                                <div style={{ fontSize: 9, color: "#4b5563" }}>{label}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Category Spend Breakdown ── */}
      <div style={{
        background: "#0f1117", border: "1px solid #1f2937",
        borderRadius: 16, padding: "20px 22px", marginBottom: 24,
      }}>
        <SectionTitle sub="Per-category spend vs limit this month · 1 CPC = ₹1 · Click a card for monthly history">
          Category spend breakdown
        </SectionTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
          {Object.entries(displaySpends).map(([cat, spent]) => {
            const meta = getMeta(cat);
            const pct = Math.round((spent / meta.monthly) * 100);
            const isOpen = expandedCat === cat;
            // CHANGE 3: month history lookup (map "xerox" back to "xerox" key)
            const hist = MONTHLY_HISTORY[cat] || null;
            const maxHist = hist ? Math.max(...Object.values(hist)) : 1;

            return (
              <div
                key={cat}
                onClick={() => setExpandedCat(isOpen ? null : cat)}
                style={{
                  background: "#080b14",
                  border: `1px solid ${isOpen ? meta.color + "55" : meta.color + "22"}`,
                  borderRadius: 12, padding: "14px 16px",
                  cursor: "pointer",
                  transition: "border-color 0.2s",
                }}
              >
                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 18 }}>{meta.icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#e5e7eb" }}>{meta.label}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: meta.color, fontFamily: "'Space Mono',monospace" }}>
                      {pct}%
                    </span>
                    <span style={{ fontSize: 9, color: "#4b5563" }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>

                <ProgressBar value={spent} max={meta.monthly} color={meta.color} />

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                  <span style={{ fontSize: 11, color: "#6b7280" }}>₹{spent.toLocaleString()} spent</span>
                  <span style={{ fontSize: 11, color: "#374151" }}>/ ₹{meta.monthly.toLocaleString()}</span>
                </div>
                <div style={{ fontSize: 10, color: "#374151", marginTop: 4 }}>Max single: ₹{meta.maxSingle.toLocaleString()}</div>

                {/* CHANGE 3: Expandable monthly history */}
                {isOpen && hist && (
                  <div style={{
                    marginTop: 12, paddingTop: 12,
                    borderTop: `1px solid ${meta.color}22`,
                  }}>
                    <div style={{ fontSize: 9, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
                      Monthly spend history
                    </div>

                    {/* Bar chart */}
                    <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 56, marginBottom: 10 }}>
                      {[["Jan", hist.jan], ["Feb", hist.feb], ["Mar", hist.mar]].map(([label, val]) => (
                        <div key={label} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                          <div style={{ fontSize: 9, color: "#6b7280", fontFamily: "'Space Mono',monospace" }}>
                            ₹{val >= 1000 ? (val / 1000).toFixed(1) + "k" : val}
                          </div>
                          <div style={{
                            width: "100%",
                            height: maxHist > 0 ? `${Math.max(4, Math.round((val / maxHist) * 36))}px` : "4px",
                            background: meta.color,
                            borderRadius: "3px 3px 0 0",
                            opacity: label === "Mar" ? 1 : 0.45,
                          }} />
                          <div style={{ fontSize: 9, color: "#4b5563" }}>{label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Row records */}
                    {[["January", hist.jan], ["February", hist.feb], ["March (so far)", hist.mar]].map(([label, val]) => {
                      const rowPct = Math.round((val / meta.monthly) * 100);
                      const rowColor = rowPct >= 90 ? "#ef4444" : rowPct >= 60 ? "#f59e0b" : "#10b981";
                      return (
                        <div key={label} style={{
                          display: "flex", justifyContent: "space-between", alignItems: "center",
                          padding: "6px 0",
                          borderBottom: `1px solid ${meta.color}11`,
                        }}>
                          <span style={{ fontSize: 11, color: "#9ca3af" }}>{label}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 11, fontFamily: "'Space Mono',monospace", color: "#e5e7eb" }}>
                              ₹{val.toLocaleString()}
                            </span>
                            <span style={{
                              fontSize: 9, fontWeight: 700, padding: "2px 6px",
                              borderRadius: 4, background: rowColor + "22", color: rowColor,
                            }}>
                              {rowPct}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Transactions */}
      <div style={{ background: "#0f1117", border: "1px solid #1f2937", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #1f2937" }}>
          <SectionTitle sub="Last 6 transactions · Click to view on-chain">
            Transaction history
          </SectionTitle>
        </div>
        {RECENT_TXS.map(tx => (
          <div key={tx.id} style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "12px 20px", borderBottom: "1px solid #111827",
            background: tx.status === "blocked" ? "#1a0a2e" : "transparent",
          }}>
            <span style={{ fontFamily: "'Space Mono',monospace", fontSize: 11, color: "#4b5563", minWidth: 52 }}>#{tx.id}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, color: "#e5e7eb", fontWeight: 500 }}>
                {tx.from} → {tx.to}
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 3, alignItems: "center" }}>
                <CategoryTag category={tx.category} />
                <span style={{ fontSize: 10, color: "#4b5563" }}>{tx.time}</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#f9fafb", fontFamily: "'Space Mono',monospace" }}>
                ₹{tx.amount.toLocaleString()}
              </div>
              <div style={{ marginTop: 4 }}>
                <ScorePill score={tx.score} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
