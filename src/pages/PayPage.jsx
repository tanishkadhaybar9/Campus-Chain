import { useState } from "react";
import { MOCK_STUDENTS, CATEGORY_META } from "../utils/constants.js";
import { computeFraudScore } from "../utils/fraudDetection.js";
import { Badge, GlowButton, ScorePill, CategoryTag, SectionTitle } from "../components/UI.jsx";

const VENDORS = [
  { id: "v1", name: "Central Canteen",   category: "canteen", icon: "🍽", desc: "Main campus canteen"         },
  { id: "v2", name: "College Accounts",  category: "fee",     icon: "🎓", desc: "Tuition & lab fees"          },
  { id: "v3", name: "Techfest 2025",     category: "event",   icon: "🎟", desc: "Annual tech festival"        },
  { id: "v4", name: "Library Fine",      category: "library", icon: "📚", desc: "Library & printing"          },
  { id: "v5", name: "Hostel Block A",    category: "hostel",  icon: "🏠", desc: "Hostel mess & maintenance"   },
  { id: "v6", name: "Campus Stationery", category: "canteen", icon: "✏️",  desc: "Books, stationery, supplies" },
];

function QRBox({ vendor }) {
  const size = 100;
  const cells = 7;
  const cell = size / cells;
  // simple deterministic QR-like pattern
  const pattern = vendor ? vendor.id.split("").map(c => c.charCodeAt(0)) : [1,2,3];
  return (
    <div style={{ width: size, height: size, borderRadius: 8, overflow: "hidden", border: "2px solid #374151", background: "#fff", padding: 6 }}>
      <svg width={size - 12} height={size - 12}>
        {Array.from({ length: cells }).map((_, r) =>
          Array.from({ length: cells }).map((_, c) => {
            const v = (pattern[(r * cells + c) % pattern.length] + r + c) % 3 === 0;
            return v ? <rect key={`${r}-${c}`} x={c * (size - 12) / cells} y={r * (size - 12) / cells} width={(size - 12) / cells - 1} height={(size - 12) / cells - 1} fill="#111" /> : null;
          })
        )}
      </svg>
    </div>
  );
}

export default function PayPage() {
  const [tab, setTab] = useState("qr");
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [category, setCategory] = useState("p2p");
  const [scanState, setScanState] = useState("idle"); // idle | scanning | result
  const [scanResult, setScanResult] = useState(null);
  const [payState, setPayState] = useState("idle"); // idle | processing | success | blocked

  const currentStudent = MOCK_STUDENTS[0];

  const handleQRPay = () => {
    if (!selectedVendor || !amount) return;
    setScanState("scanning");
    setTimeout(() => {
      const tx = { amount: Number(amount), category: selectedVendor.category, timestamp: Date.now(), recipientIsNew: false };
      const result = computeFraudScore(tx, []);
      setScanResult({ ...result, vendor: selectedVendor, amount: Number(amount) });
      setScanState("result");
    }, 1200);
  };

  const handleConfirmPay = () => {
    if (!scanResult) return;
    setPayState("processing");
    setTimeout(() => {
      setPayState(scanResult.risk === "critical" ? "blocked" : "success");
    }, 1500);
  };

  const resetQR = () => {
    setScanState("idle"); setScanResult(null); setPayState("idle");
    setAmount(""); setSelectedVendor(null);
  };

  const handleP2P = () => {
    if (!recipient || !amount) return;
    setPayState("processing");
    setTimeout(() => {
      const tx = { amount: Number(amount), category, timestamp: Date.now(), recipientIsNew: Math.random() > 0.7 };
      const result = computeFraudScore(tx, []);
      setScanResult(result);
      setPayState(result.risk === "critical" ? "blocked" : "success");
    }, 1400);
  };

  const tabs = [
    { id: "qr",   label: "📷 QR Smart Pay",    badge: "AI Pre-Screen" },
    { id: "p2p",  label: "🤝 P2P Transfer",     badge: "Velocity Guard" },
    { id: "fee",  label: "🎓 Fee Auto-Pay",     badge: "Smart Contract" },
  ];

  return (
    <div style={{ padding: "24px 28px 40px" }}>
      <SectionTitle sub="AI pre-screens every payment before execution · 1 CPC = ₹1">
        Pay &amp; Transfer
      </SectionTitle>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); resetQR(); }} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "9px 18px", borderRadius: 10, cursor: "pointer",
            border: tab === t.id ? "1px solid #4338ca" : "1px solid #1f2937",
            background: tab === t.id ? "#1e1b4b" : "#0f1117",
            fontFamily: "'Inter',sans-serif",
          }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: tab === t.id ? "#a5b4fc" : "#9ca3af" }}>{t.label}</span>
            {tab === t.id && (
              <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 20, background: "#7c3aed22", color: "#a855f7", border: "1px solid #7c3aed44" }}>
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Left: Input Form */}
        <div>
          {tab === "qr" && (
            <div style={{ background: "#0f1117", border: "1px solid #1f2937", borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#e5e7eb", marginBottom: 16 }}>Select Vendor</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
                {VENDORS.map(v => (
                  <button key={v.id} onClick={() => setSelectedVendor(v)} style={{
                    display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
                    borderRadius: 10, cursor: "pointer", textAlign: "left",
                    border: selectedVendor?.id === v.id ? `1px solid ${CATEGORY_META[v.category].color}` : "1px solid #1f2937",
                    background: selectedVendor?.id === v.id ? CATEGORY_META[v.category].color + "22" : "#080b14",
                    fontFamily: "'Inter',sans-serif",
                  }}>
                    <span style={{ fontSize: 20 }}>{v.icon}</span>
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "#e5e7eb" }}>{v.name}</div>
                      <div style={{ fontSize: 10, color: "#4b5563" }}>{v.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              {selectedVendor && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 6 }}>
                    Amount (CPC = ₹) · Max single: ₹{CATEGORY_META[selectedVendor.category].maxSingle.toLocaleString()}
                  </div>
                  <input
                    type="number" value={amount} onChange={e => setAmount(e.target.value)}
                    placeholder={`Avg ₹${CATEGORY_META[selectedVendor.category].avg}`}
                    style={{
                      width: "100%", padding: "10px 14px", borderRadius: 10,
                      background: "#080b14", border: "1px solid #374151",
                      color: "#f9fafb", fontSize: 14, fontFamily: "'Space Mono',monospace",
                    }}
                  />
                </div>
              )}

              {payState === "idle" && scanState !== "result" && (
                <GlowButton onClick={handleQRPay} color="#7c3aed" style={{ width: "100%" }}>
                  {scanState === "scanning" ? "🤖 AI Scanning..." : "📷 Scan & AI Pre-Screen"}
                </GlowButton>
              )}

              {scanState === "result" && payState === "idle" && scanResult && (
                <div>
                  <div style={{
                    background: scanResult.risk === "critical" ? "#1a0a2e" : scanResult.risk === "high" ? "#1a0a0a" : "#0a1a0f",
                    border: `1px solid ${scanResult.risk === "critical" ? "#7e22ce" : scanResult.risk === "high" ? "#991b1b" : "#166534"}`,
                    borderRadius: 10, padding: "12px 14px", marginBottom: 12,
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#e5e7eb" }}>AI Pre-Screen Result</span>
                      <ScorePill score={scanResult.score} />
                    </div>
                    {scanResult.reasons.slice(0, 2).map((r, i) => (
                      <div key={i} style={{ fontSize: 11, color: "#fca5a5", marginBottom: 4 }}>⚠ {r}</div>
                    ))}
                    {scanResult.reasons.length === 0 && (
                      <div style={{ fontSize: 11, color: "#86efac" }}>✓ No anomalies detected — transaction appears safe</div>
                    )}
                  </div>
                  {scanResult.risk !== "critical" ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <GlowButton onClick={handleConfirmPay} color="#10b981" style={{ flex: 1 }}>✓ Confirm Pay</GlowButton>
                      <GlowButton onClick={resetQR} color="#ef4444" outline style={{ flex: 1 }}>✗ Cancel</GlowButton>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: 12, color: "#e879f9", marginBottom: 8 }}>🚫 Payment blocked by AI — score too high. Admin has been alerted.</div>
                      <GlowButton onClick={resetQR} color="#6b7280" style={{ width: "100%" }}>Back</GlowButton>
                    </div>
                  )}
                </div>
              )}

              {payState === "processing" && (
                <div style={{ textAlign: "center", padding: "16px 0" }}>
                  <div style={{ fontSize: 13, color: "#a5b4fc", marginBottom: 4 }}>⛓ Executing smart contract...</div>
                  <div style={{ fontSize: 11, color: "#4b5563" }}>Writing to Polygon Mumbai blockchain</div>
                </div>
              )}
              {payState === "success" && (
                <div style={{ background: "#052e16", border: "1px solid #166534", borderRadius: 10, padding: "14px", textAlign: "center" }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>✅</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#4ade80" }}>Payment Successful!</div>
                  <div style={{ fontSize: 11, color: "#166534", marginTop: 4 }}>₹{amount} CPC sent to {selectedVendor?.name}</div>
                  <div style={{ fontSize: 10, color: "#14532d", marginTop: 2 }}>Tx hash: 0x{Math.random().toString(16).slice(2, 18)}...</div>
                  <button onClick={resetQR} style={{ marginTop: 10, fontSize: 11, color: "#4ade80", background: "transparent", border: "none", cursor: "pointer" }}>Make another payment</button>
                </div>
              )}
            </div>
          )}

          {tab === "p2p" && (
            <div style={{ background: "#0f1117", border: "1px solid #1f2937", borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#e5e7eb" }}>P2P Transfer</span>
                <Badge color="#e879f9" bg="#3b0764" border="#7e22ce">Velocity Guard Active</Badge>
              </div>
              {[
                { label: "Recipient student ID or address", value: recipient, onChange: e => setRecipient(e.target.value), placeholder: "e.g. CS21034 or 0xE5F6...7G8H" },
                { label: "Amount (CPC = ₹) · Max ₹1,000 single", value: amount, onChange: e => setAmount(e.target.value), placeholder: "e.g. 200", type: "number" },
              ].map(f => (
                <div key={f.label} style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 6 }}>{f.label}</div>
                  <input
                    type={f.type || "text"} value={f.value} onChange={f.onChange}
                    placeholder={f.placeholder}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: 10, background: "#080b14", border: "1px solid #374151", color: "#f9fafb", fontSize: 13, fontFamily: "'Inter',sans-serif" }}
                  />
                </div>
              ))}
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, color: "#6b7280", marginBottom: 6 }}>Category</div>
                <select value={category} onChange={e => setCategory(e.target.value)} style={{
                  width: "100%", padding: "10px 14px", borderRadius: 10,
                  background: "#080b14", border: "1px solid #374151", color: "#f9fafb", fontSize: 13,
                }}>
                  {Object.entries(CATEGORY_META).map(([k, v]) => (
                    <option key={k} value={k}>{v.icon} {v.label}</option>
                  ))}
                </select>
              </div>

              {payState === "idle" && <GlowButton onClick={handleP2P} color="#3b82f6" style={{ width: "100%" }}>🤝 Send with AI Check</GlowButton>}
              {payState === "processing" && <div style={{ textAlign: "center", padding: "16px 0", color: "#93c5fd", fontSize: 13 }}>🤖 AI scanning + executing contract...</div>}
              {payState === "success" && <div style={{ background: "#052e16", border: "1px solid #166534", borderRadius: 10, padding: "14px", textAlign: "center" }}><div style={{ fontSize: 22 }}>✅</div><div style={{ fontSize: 14, fontWeight: 700, color: "#4ade80", marginTop: 4 }}>Transfer Successful!</div><div style={{ fontSize: 11, color: "#166534", marginTop: 4 }}>₹{amount} CPC sent · AI Score: {scanResult?.score || 0}</div><button onClick={() => { resetQR(); setPayState("idle"); setScanResult(null); }} style={{ marginTop: 10, fontSize: 11, color: "#4ade80", background: "transparent", border: "none", cursor: "pointer" }}>New transfer</button></div>}
              {payState === "blocked" && <div style={{ background: "#1a0a2e", border: "1px solid #7e22ce", borderRadius: 10, padding: "14px", textAlign: "center" }}><div style={{ fontSize: 22 }}>🚫</div><div style={{ fontSize: 14, fontWeight: 700, color: "#e879f9", marginTop: 4 }}>Transfer Blocked!</div><div style={{ fontSize: 11, color: "#a855f7", marginTop: 4 }}>AI Score: {scanResult?.score} — Velocity anomaly detected</div><button onClick={() => { resetQR(); setPayState("idle"); setScanResult(null); }} style={{ marginTop: 10, fontSize: 11, color: "#a855f7", background: "transparent", border: "none", cursor: "pointer" }}>Try again</button></div>}
            </div>
          )}

          {tab === "fee" && (
            <div style={{ background: "#0f1117", border: "1px solid #1f2937", borderRadius: 16, padding: "20px 22px" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#e5e7eb", marginBottom: 16 }}>Upcoming Fees</div>
              {[
                { name: "Semester Tuition Fee",  amount: 45000, due: "Dec 31, 2025", status: "pending",   icon: "🎓" },
                { name: "Laboratory Charges",    amount: 3500,  due: "Dec 15, 2025", status: "pending",   icon: "🔬" },
                { name: "Library Annual Fee",    amount: 500,   due: "Jan 5, 2026",  status: "scheduled", icon: "📚" },
                { name: "Hostel Maintenance Q4", amount: 1200,  due: "Dec 20, 2025", status: "paid",      icon: "🏠" },
              ].map(fee => (
                <div key={fee.name} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "12px 0", borderBottom: "1px solid #111827",
                }}>
                  <span style={{ fontSize: 20 }}>{fee.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: "#e5e7eb", fontWeight: 500 }}>{fee.name}</div>
                    <div style={{ fontSize: 11, color: "#4b5563", marginTop: 2 }}>Due: {fee.due}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#f9fafb", fontFamily: "'Space Mono',monospace" }}>₹{fee.amount.toLocaleString()}</div>
                    <div style={{ marginTop: 4 }}>
                      {fee.status === "paid"
                        ? <Badge color="#4ade80" bg="#052e16" border="#166534">✓ PAID</Badge>
                        : fee.status === "scheduled"
                        ? <Badge color="#93c5fd" bg="#1e3a5f" border="#1e40af">⏰ AUTO</Badge>
                        : <GlowButton color="#6366f1" style={{ padding: "4px 12px", fontSize: 11 }}>Pay Now</GlowButton>
                      }
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: How it works + QR display */}
        <div>
          {tab === "qr" && selectedVendor && (
            <div style={{ background: "#0f1117", border: `1px solid ${CATEGORY_META[selectedVendor.category].color}44`, borderRadius: 16, padding: "20px 22px", marginBottom: 16 }}>
              <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 12 }}>Vendor QR Code</div>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <QRBox vendor={selectedVendor} />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#f9fafb" }}>{selectedVendor.name}</div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>{selectedVendor.desc}</div>
                  <CategoryTag category={selectedVendor.category} />
                  <div style={{ fontSize: 11, color: "#4b5563", marginTop: 8 }}>
                    Avg transaction: ₹{CATEGORY_META[selectedVendor.category].avg}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ background: "#080c18", border: "1px solid #1e3a5f", borderRadius: 16, padding: "18px 20px" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#93c5fd", marginBottom: 14 }}>🤖 How AI Pre-Screening Works</div>
            {[
              { step: "1", t: "You initiate payment",      d: "Enter amount, select vendor or recipient", c: "#3b82f6" },
              { step: "2", t: "AI scans in 300ms",         d: "Isolation Forest checks 7 signals simultaneously", c: "#7c3aed" },
              { step: "3", t: "Risk assessment returned",  d: "Score 0–100 with specific reasons if flagged", c: "#f59e0b" },
              { step: "4", t: "Smart contract decides",    d: "< 75: execute. ≥ 75: block + reverse + alert admin", c: "#10b981" },
            ].map(s => (
              <div key={s.step} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                <div style={{ width: 22, height: 22, borderRadius: "50%", background: s.c + "33", border: `1px solid ${s.c}66`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: s.c, flexShrink: 0 }}>{s.step}</div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb" }}>{s.t}</div>
                  <div style={{ fontSize: 11, color: "#6b7280" }}>{s.d}</div>
                </div>
              </div>
            ))}
            <div style={{ marginTop: 12, padding: "10px 12px", background: "#0a0a1a", borderRadius: 8, border: "1px solid #3730a3" }}>
              <div style={{ fontSize: 11, color: "#a5b4fc" }}>
                ★ This is the unique part: AI checks <strong style={{ color: "#c7d2fe" }}>BEFORE</strong> the smart contract executes — not after. Prevention, not detection.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
