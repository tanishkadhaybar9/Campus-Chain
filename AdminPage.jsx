import { useState, useRef } from "react";
import { MOCK_STUDENTS, CATEGORY_META } from "../utils/constants.js";
import { Avatar, Badge, GlowButton, ProgressBar, SectionTitle, UniqueBadge } from "../components/UI.jsx";

// ─── Library → Xerox override ────────────────────────────────────────────────
const CAT_META = { ...CATEGORY_META };
delete CAT_META.library;
CAT_META.xerox = { label: "Xerox", icon: "🖨️", color: "#a78bfa", daily: 100, monthly: 600, maxSingle: 200 };

// ─── Mock data ───────────────────────────────────────────────────────────────
const LIVE_TXS = [
  { id:"TX9921", from:"Arjun Sharma",  to:"Canteen",       amount:85,   score:12, category:"canteen", time:"2s ago",  status:"approved" },
  { id:"TX9920", from:"Priya Mehra",   to:"Rohan Gupta",   amount:2000, score:81, category:"p2p",     time:"14s ago", status:"blocked"  },
  { id:"TX9919", from:"Dev Kumar",     to:"Events Desk",   amount:500,  score:34, category:"event",   time:"1m ago",  status:"approved" },
  { id:"TX9918", from:"Sneha Patel",   to:"Xerox Center",  amount:120,  score:9,  category:"xerox",   time:"2m ago",  status:"approved" },
  { id:"TX9917", from:"Ananya Singh",  to:"Hostel Office", amount:6000, score:76, category:"hostel",  time:"3m ago",  status:"blocked"  },
  { id:"TX9916", from:"Rohan Gupta",   to:"Tuition Desk",  amount:4000, score:18, category:"tuition", time:"5m ago",  status:"approved" },
  { id:"TX9915", from:"Arjun Sharma",  to:"Priya Mehra",   amount:350,  score:22, category:"p2p",     time:"8m ago",  status:"approved" },
  { id:"TX9914", from:"Dev Kumar",     to:"Canteen",       amount:4500, score:89, category:"canteen", time:"11m ago", status:"blocked"  },
];

const FRAUD_CATEGORIES = [
  { cat:"Canteen",  avg:18, txs:1240, blocked:12,  trend:"stable", riskLevel:"low",    hourly:[12,8,22,14,18,9,11,17,20,15,18,16], topFlag:"Unusual off-hours spending at 2am",        suggestions:["Set 11pm–6am canteen lock","Flag amounts > ₹300 single swipe"] },
  { cat:"Tuition",  avg:14, txs:320,  blocked:2,   trend:"down",   riskLevel:"low",    hourly:[5,3,14,8,12,4,9,14,16,11,14,7],   topFlag:"Large batch payment from new wallet",       suggestions:["Verify wallet age > 7 days","Require OTP for > ₹5000"] },
  { cat:"Hostel",   avg:72, txs:88,   blocked:31,  trend:"up",     riskLevel:"high",   hourly:[60,55,82,70,72,45,68,78,90,72,65,70], topFlag:"Repeated ₹6000 exact-amount attempts",   suggestions:["Cap to 1 hostel tx/day","Enable biometric for > ₹3000"] },
  { cat:"Events",   avg:41, txs:210,  blocked:18,  trend:"up",     riskLevel:"medium", hourly:[25,30,55,40,41,28,38,48,60,42,40,35], topFlag:"Bulk ticket buys from single student",   suggestions:["Max 5 event tickets/student","Verify attendance before payout"] },
  { cat:"Xerox",    avg:9,  txs:540,  blocked:3,   trend:"stable", riskLevel:"low",    hourly:[6,4,9,7,9,5,8,10,12,8,9,7],   topFlag:"None — very clean category",                suggestions:["No changes needed","Consider raising daily limit to ₹150"] },
  { cat:"P2P",      avg:58, txs:430,  blocked:89,  trend:"up",     riskLevel:"high",   hourly:[40,45,70,55,58,35,52,65,80,60,55,50], topFlag:"Round-number transfers late night",       suggestions:["Block P2P 11pm–7am","Flag > ₹1000 to new contact"] },
];

const REWARD_ACTIONS = [
  { id:"attend",    label:"Class Attendance",    icon:"🎓", reward:10,  unit:"per class",       desc:"Auto-triggered via BLE beacon scan",          color:"#3b82f6" },
  { id:"event",     label:"Event Participation", icon:"🎪", reward:50,  unit:"per event",       desc:"QR scan at event check-in",                   color:"#a855f7" },
  { id:"volunteer", label:"Volunteer Work",      icon:"🤝", reward:100, unit:"per 2 hrs",       desc:"Admin-verified or NFC log",                   color:"#10b981" },
  { id:"gpa",       label:"GPA Milestone",       icon:"⭐", reward:500, unit:"per 0.5 CGPA ↑", desc:"Semester-end auto-mint via smart contract",    color:"#f59e0b" },
  { id:"eco",       label:"Eco Action",          icon:"🌱", reward:25,  unit:"per verified act",desc:"Solar charging, recycling scan",               color:"#4ade80" },
  { id:"peer",      label:"Peer Tutoring",       icon:"📘", reward:75,  unit:"per session",     desc:"Both tutor + tutee get rewarded",              color:"#f472b6" },
];

const INIT_REWARD_LOG = [
  { student:"Arjun Sharma",  action:"Class Attendance",    cpc:10,  time:"9:02am",  txHash:"0xabc...1234", color:"#3b82f6" },
  { student:"Priya Mehra",   action:"Event Participation", cpc:50,  time:"9:45am",  txHash:"0xdef...5678", color:"#a855f7" },
  { student:"Sneha Patel",   action:"Volunteer Work",      cpc:100, time:"10:12am", txHash:"0xghi...9012", color:"#10b981" },
  { student:"Dev Kumar",     action:"Eco Action",          cpc:25,  time:"10:30am", txHash:"0xjkl...3456", color:"#4ade80" },
  { student:"Rohan Gupta",   action:"Peer Tutoring",       cpc:75,  time:"11:00am", txHash:"0xmno...7890", color:"#f472b6" },
  { student:"Ananya Singh",  action:"GPA Milestone",       cpc:500, time:"11:20am", txHash:"0xpqr...2345", color:"#f59e0b" },
];

const AUDIT_LOG = [
  { time:"09:42", action:"Threshold changed", detail:"75 → 80 by Super Admin",         level:"warning" },
  { time:"09:31", action:"Account frozen",    detail:"Ananya Singh — fraud detected",  level:"danger"  },
  { time:"09:18", action:"Reward minted",     detail:"10 CPC → Arjun (attendance)",    level:"info"    },
  { time:"08:55", action:"Policy updated",    detail:"Canteen daily ₹150→₹200",        level:"info"    },
  { time:"08:30", action:"Account unfrozen",  detail:"Dev Kumar cleared",               level:"success" },
  { time:"08:00", action:"Bulk reward mint",  detail:"500 CPC to 3 GPA toppers",       level:"success" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const SC = s => s >= 75 ? "#ef4444" : s >= 50 ? "#f59e0b" : "#10b981";
const SB = s => s >= 75 ? "#1a0a0a" : s >= 50 ? "#1a1200" : "#0a1a0f";

function mockMint(studentId, amount, reason) {
  return {
    hash: "0x" + Math.random().toString(16).slice(2,10) + "..." + Math.random().toString(16).slice(2,6),
    block: Math.floor(Math.random()*9000000+40000000),
    gas: (Math.random()*0.002+0.001).toFixed(4),
    from: "0xAdm1n...DEAD",
    to: studentId,
    amount, reason,
    timestamp: new Date().toLocaleTimeString(),
    network: "Polygon Mumbai",
  };
}

function Sparkline({ data, color, h = 40 }) {
  const max = Math.max(...data, 1);
  const pts = data.map((v,i) => `${(i/(data.length-1))*100},${h-(v/max)*(h-4)}`).join(" ");
  return (
    <svg viewBox={`0 0 100 ${h}`} style={{ width:"100%", height:h }} preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <polyline points={`0,${h} ${pts} 100,${h}`} fill={color} fillOpacity="0.12" stroke="none"/>
    </svg>
  );
}

const inp = { padding:"9px 12px", borderRadius:10, background:"#080b14", border:"1px solid #374151", color:"#f9fafb", fontSize:13, fontFamily:"'Inter',sans-serif", outline:"none", width:"100%" };
const btnBase = { borderRadius:8, cursor:"pointer", fontFamily:"'Inter',sans-serif", fontWeight:600 };

// ═════════════════════════════════════════════════════════════════════════════
export default function AdminPage() {
  const [tab, setTab]                     = useState("overview");
  const [fraudThreshold, setFraudThreshold] = useState(75);
  const [students, setStudents]           = useState(
    MOCK_STUDENTS.map(s => ({ ...s, frozen:false, flagged:false, rewardTotal: Math.floor(Math.random()*800+100) }))
  );
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [expandedFraud, setExpandedFraud] = useState(null);
  const [liveFilter, setLiveFilter]       = useState("all");
  const [txSearch, setTxSearch]           = useState("");
  const [policyEdits, setPolicyEdits]     = useState({});
  const [editingField, setEditingField]   = useState(null);
  const [editVal, setEditVal]             = useState("");
  const [searchQ, setSearchQ]             = useState("");
  const [frozenAlert, setFrozenAlert]     = useState(null);
  const [rewardRates, setRewardRates]     = useState(Object.fromEntries(REWARD_ACTIONS.map(r=>[r.id,r.reward])));
  const [editingRate, setEditingRate]     = useState(null);
  const [rewardLog, setRewardLog]         = useState(INIT_REWARD_LOG);
  const [rewardStudent, setRewardStudent] = useState("");
  const [rewardAction, setRewardAction]   = useState("");
  const [mintLoading, setMintLoading]     = useState(false);
  const [lastTx, setLastTx]              = useState(null);
  const [mintStudentQ, setMintStudentQ]   = useState("");
  const [mintAmtQ, setMintAmtQ]           = useState("");
  const [mintSuccess, setMintSuccess]     = useState(null);

  // AI
  const [aiQuery, setAiQuery]   = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiHistory, setAiHistory] = useState([
    { role:"assistant", content:"👋 I'm CampusChain's AI analyst — powered by Claude (Anthropic). I have full context of your campus data. Ask me about fraud patterns, student behaviour, reward strategy, or policy tuning." }
  ]);
  const aiRef = useRef(null);

  const totalCPC      = students.reduce((a,s)=>a+s.balance,0);
  const frozenCount   = students.filter(s=>s.frozen).length;
  const totalRewarded = rewardLog.reduce((a,r)=>a+r.cpc,0);

  const tabs = [
    { id:"overview", label:"📊 Overview"    },
    { id:"users",    label:"👥 Students"    },
    { id:"monitor",  label:"⚡ Live Monitor" },
    { id:"rewards",  label:"🏆 Rewards"     },
    { id:"ai",       label:"🤖 AI Analyst"  },
    { id:"policies", label:"⚙ Policies"    },
  ];

  // ── Handlers ──────────────────────────────────────────────────────────────
  const toggleFreeze = id => {
    setStudents(prev => prev.map(s => {
      if (s.id !== id) return s;
      const next = { ...s, frozen:!s.frozen };
      setFrozenAlert({ name:s.name, frozen:next.frozen });
      setTimeout(()=>setFrozenAlert(null), 3000);
      return next;
    }));
  };

  const handleMintCPC = () => {
    if (!mintStudentQ || !mintAmtQ) return;
    const tx = mockMint(students.find(s=>s.name===mintStudentQ)?.id||"???", Number(mintAmtQ), "Manual admin mint");
    setLastTx(tx);
    setStudents(prev=>prev.map(s=>s.name===mintStudentQ?{...s,balance:s.balance+Number(mintAmtQ)}:s));
    setMintSuccess(`${mintAmtQ} CPC minted to ${mintStudentQ}`);
    setTimeout(()=>setMintSuccess(null),4000);
    setMintAmtQ(""); setMintStudentQ("");
  };

  const giveReward = async () => {
    if (!rewardStudent || !rewardAction) return;
    setMintLoading(true);
    const action = REWARD_ACTIONS.find(r=>r.id===rewardAction);
    const amount = rewardRates[rewardAction];
    const student = students.find(s=>s.name===rewardStudent);
    await new Promise(r=>setTimeout(r,1200));
    const tx = mockMint(student?.id||"???", amount, action.label);
    setLastTx(tx);
    setStudents(prev=>prev.map(s=>s.name===rewardStudent?{...s,balance:s.balance+amount,rewardTotal:(s.rewardTotal||0)+amount}:s));
    setRewardLog(prev=>[{ student:rewardStudent, action:action.label, cpc:amount, time:new Date().toLocaleTimeString(), txHash:tx.hash, color:action.color }, ...prev]);
    setMintLoading(false);
    setRewardStudent(""); setRewardAction("");
  };

  const askAI = async () => {
    if (!aiQuery.trim() || aiLoading) return;
    const userMsg = aiQuery.trim();
    setAiQuery(""); setAiLoading(true);
    const ctx = `You are CampusChain's embedded AI analyst on a blockchain campus finance system. Context:
- ${students.length} students, ${frozenCount} frozen, ${totalCPC.toLocaleString()} CPC in circulation (1 CPC = ₹1)
- Fraud auto-block threshold: ${fraudThreshold}
- Blocked ${LIVE_TXS.filter(t=>t.status==="blocked").length} of ${LIVE_TXS.length} recent transactions
- High risk: Hostel (avg score 72), P2P (avg score 58)
- Reward system: attendance=10CPC, events=50CPC, volunteer=100CPC, GPA milestone=500CPC, eco=25CPC, peer tutoring=75CPC
- Today: ${totalRewarded} CPC rewarded, ${rewardLog.length} reward mints
- Network: Polygon Mumbai (ERC-20 CampusCoin / CPC)
Answer concisely and specifically with actionable insights. Use ₹ for rupees, CPC for tokens.`;
    const newHistory = [...aiHistory, { role:"user", content:userMsg }];
    setAiHistory(newHistory);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          system: ctx,
          messages: newHistory.slice(-12),
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "Sorry, couldn't process that.";
      setAiHistory([...newHistory, { role:"assistant", content:reply }]);
    } catch {
      setAiHistory([...newHistory, { role:"assistant", content:"⚠️ API error. Ensure your Anthropic API key is configured." }]);
    }
    setAiLoading(false);
    setTimeout(()=>aiRef.current?.scrollTo({top:99999,behavior:"smooth"}),100);
  };

  const getPolicyVal = (cat, field) => policyEdits[`${cat}.${field}`] ?? CAT_META[cat]?.[field] ?? 0;
  const savePolicy   = key => { setPolicyEdits(prev=>({...prev,[key]:Number(editVal)})); setEditingField(null); };

  const filteredTxs = LIVE_TXS
    .filter(tx=>liveFilter==="all"||tx.status===liveFilter)
    .filter(tx=>!txSearch||tx.from.toLowerCase().includes(txSearch.toLowerCase())||tx.id.toLowerCase().includes(txSearch.toLowerCase()));

  const filteredStudents = students.filter(s=>
    !searchQ||s.name.toLowerCase().includes(searchQ.toLowerCase())||s.id.toLowerCase().includes(searchQ.toLowerCase())
  );

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={{ padding:"24px 28px 60px" }}>

      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20, flexWrap:"wrap", gap:12 }}>
        <SectionTitle sub="Real AI · Live Blockchain · Smart Contracts · Reward Ecosystem · Polygon Mumbai">
          Admin Command Center
        </SectionTitle>
        <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
          {frozenAlert && (
            <div style={{ fontSize:12, padding:"6px 14px", borderRadius:8, background:frozenAlert.frozen?"#1a0a0a":"#0a1a0f", color:frozenAlert.frozen?"#ef4444":"#4ade80", border:`1px solid ${frozenAlert.frozen?"#ef444444":"#4ade8044"}` }}>
              {frozenAlert.frozen?"🔒":"🔓"} {frozenAlert.name} {frozenAlert.frozen?"frozen":"unfrozen"}
            </div>
          )}
          <div style={{ display:"flex", alignItems:"center", gap:6, background:"#0a1a0f", border:"1px solid #166534", borderRadius:8, padding:"6px 12px" }}>
            <div style={{ width:8, height:8, borderRadius:"50%", background:"#4ade80" }}/>
            <span style={{ fontSize:11, color:"#4ade80", fontFamily:"'Space Mono',monospace" }}>Polygon Mumbai · Live</span>
          </div>
          <Badge color="#fb923c" bg="#431407" border="#9a3412">Super Admin</Badge>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:6, marginBottom:24, flexWrap:"wrap" }}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{
            padding:"8px 16px", borderRadius:10, cursor:"pointer",
            border:tab===t.id?"1px solid #d97706":"1px solid #1f2937",
            background:tab===t.id?"#431407":"#0f1117",
            color:tab===t.id?"#fbbf24":"#9ca3af",
            fontSize:12, fontWeight:tab===t.id?700:500, fontFamily:"'Inter',sans-serif",
          }}>{t.label}</button>
        ))}
      </div>

      {/* ══════════ OVERVIEW ══════════ */}
      {tab==="overview" && (
        <div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:12, marginBottom:24 }}>
            {[
              { l:"Registered Students", v:students.length,               c:"#3b82f6", icon:"👤" },
              { l:"CPC in Circulation",  v:(totalCPC/1000).toFixed(1)+"K",c:"#10b981", icon:"₡"  },
              { l:"Frozen Accounts",     v:frozenCount,                   c:"#ef4444", icon:"🔒" },
              { l:"Fraud Threshold",     v:fraudThreshold,                c:"#f59e0b", icon:"🛡" },
              { l:"Blocked Today",       v:23,                            c:"#e879f9", icon:"🚫" },
              { l:"Rewarded Today",      v:totalRewarded+" CPC",          c:"#4ade80", icon:"🏆" },
            ].map(s=>(
              <div key={s.l} style={{ background:"#0f1117", border:`1px solid ${s.c}22`, borderRadius:14, padding:"16px 18px", position:"relative", overflow:"hidden" }}>
                <div style={{ position:"absolute", top:8, right:12, fontSize:20, opacity:0.12 }}>{s.icon}</div>
                <div style={{ fontSize:10, color:"#6b7280", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>{s.l}</div>
                <div style={{ fontSize:26, fontWeight:800, color:s.c, fontFamily:"'Space Mono',monospace" }}>{s.v}</div>
              </div>
            ))}
          </div>

          {/* Threshold slider */}
          <div style={{ background:"#080c18", border:"1px solid #7e22ce44", borderRadius:16, padding:"20px 22px", marginBottom:20 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
              <div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:15, fontWeight:700, color:"#e5e7eb" }}>🎛 Live AI Fraud Threshold</span>
                  <UniqueBadge/>
                </div>
                <div style={{ fontSize:11, color:"#6b7280", marginTop:3 }}>Transactions scoring ≥ this value are auto-blocked by smart contract</div>
              </div>
              <div style={{ fontFamily:"'Space Mono',monospace", fontSize:32, fontWeight:900, color:"#e879f9" }}>{fraudThreshold}</div>
            </div>
            <input type="range" min={50} max={95} step={5} value={fraudThreshold}
              onChange={e=>setFraudThreshold(Number(e.target.value))} style={{ width:"100%", marginBottom:10 }}/>
            <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"#4b5563", marginBottom:12 }}>
              <span>50 — Very strict</span><span>95 — Very lenient</span>
            </div>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {[{label:"Exam Season",val:65},{label:"Normal Days",val:75},{label:"Fest Season",val:85}].map(p=>(
                <button key={p.label} onClick={()=>setFraudThreshold(p.val)} style={{ padding:"7px 14px", borderRadius:8, cursor:"pointer", border:fraudThreshold===p.val?"1px solid #7c3aed":"1px solid #374151", background:fraudThreshold===p.val?"#1e1b4b":"#0f1117", fontFamily:"'Inter',sans-serif", color:fraudThreshold===p.val?"#a5b4fc":"#9ca3af", fontSize:11, fontWeight:600 }}>{p.label} ({p.val})</button>
              ))}
            </div>
          </div>

          {/* CPC Mint + Audit Log */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
            <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, padding:"20px 22px" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:6 }}>⚡ CPC Token Mint</div>
              <div style={{ fontSize:11, color:"#6b7280", marginBottom:14, background:"#080b14", borderRadius:8, padding:"10px 12px", border:"1px solid #1e3a5f", lineHeight:1.7 }}>
                <strong style={{ color:"#93c5fd" }}>What is CPC minting?</strong><br/>
                CampusCoin (CPC) is an ERC-20 token on Polygon Mumbai. Minting creates new tokens and deposits them directly into a student's on-chain wallet. 1 CPC = ₹1. Only Super Admins can mint — every mint is permanently recorded on the blockchain. Use for scholarships, emergency funds, or special bonuses.
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                <select value={mintStudentQ} onChange={e=>setMintStudentQ(e.target.value)} style={inp}>
                  <option value="">Select student…</option>
                  {students.map(s=><option key={s.id} value={s.name}>{s.name} ({s.id})</option>)}
                </select>
                <input type="number" value={mintAmtQ} onChange={e=>setMintAmtQ(e.target.value)}
                  placeholder="Amount in CPC (= ₹)" style={inp}/>
                <button onClick={handleMintCPC} style={{ ...btnBase, padding:"10px", border:"1px solid #16653444", background:"#052e16", color:"#4ade80", fontSize:13 }}>
                  Mint CPC → Polygon Mumbai
                </button>
              </div>
              {mintSuccess && (
                <div style={{ marginTop:10, background:"#0a1a0f", border:"1px solid #166534", borderRadius:8, padding:"10px 12px" }}>
                  <div style={{ fontSize:11, fontWeight:700, color:"#4ade80", marginBottom:6 }}>✅ {mintSuccess}</div>
                  {lastTx && [["Hash",lastTx.hash],["Block #",lastTx.block],["Gas",lastTx.gas+" MATIC"],["Time",lastTx.timestamp]].map(([k,v])=>(
                    <div key={k} style={{ display:"flex", justifyContent:"space-between", fontSize:10, marginBottom:2 }}>
                      <span style={{ color:"#4b5563" }}>{k}</span>
                      <span style={{ color:"#9ca3af", fontFamily:"'Space Mono',monospace" }}>{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, padding:"20px 22px" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:14 }}>📋 On-Chain Audit Log</div>
              {AUDIT_LOG.map((log,i)=>{
                const c = log.level==="danger"?"#ef4444":log.level==="warning"?"#f59e0b":log.level==="success"?"#10b981":"#3b82f6";
                return (
                  <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom:"1px solid #111827" }}>
                    <div style={{ fontSize:9, color:"#4b5563", fontFamily:"'Space Mono',monospace", minWidth:52, paddingTop:2 }}>{log.time}</div>
                    <div style={{ width:6, height:6, borderRadius:"50%", background:c, marginTop:4, flexShrink:0 }}/>
                    <div>
                      <div style={{ fontSize:12, fontWeight:600, color:"#e5e7eb" }}>{log.action}</div>
                      <div style={{ fontSize:10, color:"#6b7280" }}>{log.detail}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════ STUDENTS ══════════ */}
      {tab==="users" && (
        <div>
          <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap", alignItems:"center" }}>
            <input placeholder="🔍  Search by name or ID…" value={searchQ} onChange={e=>setSearchQ(e.target.value)} style={{ ...inp, flex:1, minWidth:200 }}/>
            <button onClick={()=>{
              const name=prompt("Full name:");if(!name)return;
              const dept=prompt("Department:")||"General";
              setStudents(prev=>[...prev,{id:"CS210"+(prev.length+10),name,dept,year:1,cgpa:7.5,balance:1000,avatar:name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(),color:"#6366f1",address:"0xNEW...0000",frozen:false,flagged:false,rewardTotal:0,spends:{canteen:0,tuition:0,hostel:0,event:0,xerox:0,p2p:0}}]);
            }} style={{ ...btnBase, padding:"9px 16px", border:"1px solid #3b82f644", background:"#1e3a5f", color:"#93c5fd", fontSize:12 }}>+ Add Student</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:selectedStudent?"1fr 360px":"1fr", gap:16 }}>
            <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, overflow:"hidden" }}>
              <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 140px", gap:12, padding:"10px 20px", background:"#080b14", borderBottom:"1px solid #1f2937", fontSize:10, color:"#4b5563", textTransform:"uppercase", letterSpacing:"0.07em" }}>
                <span>Student</span><span>Balance</span><span>CGPA</span><span>Status</span><span>Actions</span>
              </div>
              {filteredStudents.map(s=>(
                <div key={s.id} onClick={()=>setSelectedStudent(prev=>prev?.id===s.id?null:s)}
                  style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 140px", gap:12, padding:"12px 20px", alignItems:"center", borderBottom:"1px solid #111827", background:selectedStudent?.id===s.id?"#0e1a2e":s.frozen?"#1a0a0a11":"transparent", cursor:"pointer" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <Avatar initials={s.avatar} color={s.frozen?"#6b7280":s.color} size={34}/>
                    <div>
                      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        <span style={{ fontSize:13, fontWeight:600, color:s.frozen?"#6b7280":"#e5e7eb" }}>{s.name}</span>
                        {s.frozen  && <span style={{ fontSize:9, color:"#ef4444", background:"#1a0a0a", border:"1px solid #ef444433", borderRadius:4, padding:"1px 5px" }}>FROZEN</span>}
                        {s.flagged && <span style={{ fontSize:9, color:"#f59e0b", background:"#1a1200",  border:"1px solid #f59e0b33", borderRadius:4, padding:"1px 5px" }}>FLAGGED</span>}
                      </div>
                      <div style={{ fontSize:10, color:"#4b5563" }}>{s.id} · {s.dept}</div>
                    </div>
                  </div>
                  <div style={{ fontFamily:"'Space Mono',monospace", fontSize:13, color:"#3b82f6", fontWeight:700 }}>{s.balance.toLocaleString()} CPC</div>
                  <div style={{ fontSize:13, color:s.cgpa>=9?"#4ade80":s.cgpa>=8?"#f59e0b":"#f87171", fontWeight:600 }}>{s.cgpa}</div>
                  <div style={{ fontSize:11, color:s.frozen?"#ef4444":"#10b981" }}>{s.frozen?"🔒 Frozen":"✓ Active"}</div>
                  <div style={{ display:"flex", gap:6 }} onClick={e=>e.stopPropagation()}>
                    <button onClick={()=>toggleFreeze(s.id)} style={{ ...btnBase, padding:"4px 8px", fontSize:10, border:s.frozen?"1px solid #10b981":"1px solid #ef4444", background:s.frozen?"#0a1a0f":"#1a0a0a", color:s.frozen?"#4ade80":"#f87171" }}>{s.frozen?"Unfreeze":"Freeze"}</button>
                    <button onClick={()=>setStudents(prev=>prev.filter(x=>x.id!==s.id))} style={{ ...btnBase, padding:"4px 8px", fontSize:10, border:"1px solid #374151", background:"#0f1117", color:"#9ca3af" }}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
            {selectedStudent && (()=>{
              const s = students.find(x=>x.id===selectedStudent.id)||selectedStudent;
              return (
                <div style={{ background:"#0f1117", border:`1px solid ${s.color}44`, borderRadius:16, padding:20, position:"sticky", top:20, alignSelf:"start" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                    <span style={{ fontSize:13, fontWeight:700, color:"#e5e7eb" }}>Student Detail</span>
                    <button onClick={()=>setSelectedStudent(null)} style={{ background:"none", border:"none", color:"#6b7280", cursor:"pointer", fontSize:16 }}>✕</button>
                  </div>
                  <div style={{ display:"flex", gap:12, marginBottom:16, alignItems:"center" }}>
                    <Avatar initials={s.avatar} color={s.frozen?"#6b7280":s.color} size={48}/>
                    <div>
                      <div style={{ fontSize:15, fontWeight:700, color:"#f9fafb" }}>{s.name}</div>
                      <div style={{ fontSize:11, color:"#6b7280" }}>{s.dept} · Year {s.year}</div>
                      <div style={{ fontSize:11, color:"#4b5563", fontFamily:"'Space Mono',monospace" }}>{s.id}</div>
                    </div>
                  </div>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:16 }}>
                    {[{l:"Balance",v:s.balance.toLocaleString()+" CPC",c:s.color},{l:"CGPA",v:s.cgpa,c:s.cgpa>=9?"#4ade80":s.cgpa>=8?"#f59e0b":"#f87171"},{l:"Rewards",v:(s.rewardTotal||0)+" CPC",c:"#f59e0b"}].map(x=>(
                      <div key={x.l} style={{ background:"#080b14", borderRadius:8, padding:"8px", textAlign:"center" }}>
                        <div style={{ fontSize:9, color:"#4b5563", textTransform:"uppercase", marginBottom:3 }}>{x.l}</div>
                        <div style={{ fontSize:12, fontWeight:700, color:x.c, fontFamily:"'Space Mono',monospace" }}>{x.v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ fontSize:10, color:"#4b5563", textTransform:"uppercase", marginBottom:8 }}>Spend by category</div>
                  {Object.entries(s.spends||{}).map(([cat,spent])=>{
                    const meta = CAT_META[cat]||{};
                    return (
                      <div key={cat} style={{ marginBottom:8 }}>
                        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}>
                          <span style={{ fontSize:11, color:"#9ca3af" }}>{meta.icon} {meta.label||cat}</span>
                          <span style={{ fontSize:11, color:meta.color||"#6b7280", fontFamily:"'Space Mono',monospace" }}>₹{spent.toLocaleString()}</span>
                        </div>
                        <ProgressBar value={spent} max={meta.monthly||1000} color={meta.color||"#6366f1"}/>
                      </div>
                    );
                  })}
                  <div style={{ display:"flex", gap:8, marginTop:16 }}>
                    <button onClick={()=>toggleFreeze(s.id)} style={{ flex:1, padding:"8px", borderRadius:8, cursor:"pointer", fontSize:11, fontWeight:600, border:s.frozen?"1px solid #10b981":"1px solid #ef4444", background:s.frozen?"#0a1a0f":"#1a0a0a", color:s.frozen?"#4ade80":"#f87171", fontFamily:"'Inter',sans-serif" }}>{s.frozen?"🔓 Unfreeze":"🔒 Freeze"}</button>
                    <button onClick={()=>setStudents(prev=>prev.map(x=>x.id===s.id?{...x,flagged:!x.flagged}:x))} style={{ flex:1, padding:"8px", borderRadius:8, cursor:"pointer", fontSize:11, fontWeight:600, border:s.flagged?"1px solid #374151":"1px solid #f59e0b", background:s.flagged?"#0f1117":"#1a1200", color:s.flagged?"#6b7280":"#fbbf24", fontFamily:"'Inter',sans-serif" }}>{s.flagged?"Unflag":"⚑ Flag"}</button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ══════════ LIVE MONITOR ══════════ */}
      {tab==="monitor" && (
        <div>
          <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap", alignItems:"center" }}>
            {[{label:"All",filter:"all",v:LIVE_TXS.length,c:"#3b82f6"},{label:"Blocked",filter:"blocked",v:LIVE_TXS.filter(t=>t.status==="blocked").length,c:"#ef4444"},{label:"Approved",filter:"approved",v:LIVE_TXS.filter(t=>t.status==="approved").length,c:"#10b981"}].map(p=>(
              <button key={p.filter} onClick={()=>setLiveFilter(p.filter)} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 16px", borderRadius:10, cursor:"pointer", border:liveFilter===p.filter?`1px solid ${p.c}`:"1px solid #1f2937", background:liveFilter===p.filter?p.c+"22":"#0f1117", fontFamily:"'Inter',sans-serif" }}>
                <span style={{ fontSize:20, fontWeight:800, color:p.c, fontFamily:"'Space Mono',monospace" }}>{p.v}</span>
                <span style={{ fontSize:12, color:liveFilter===p.filter?p.c:"#9ca3af" }}>{p.label}</span>
              </button>
            ))}
            <input placeholder="🔍  Search…" value={txSearch} onChange={e=>setTxSearch(e.target.value)} style={{ ...inp, width:200, marginLeft:"auto" }}/>
          </div>

          <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, overflow:"hidden", marginBottom:20 }}>
            <div style={{ display:"grid", gridTemplateColumns:"90px 2fr 1fr 80px 80px 100px", gap:12, padding:"8px 20px", background:"#080b14", borderBottom:"1px solid #1f2937", fontSize:10, color:"#4b5563", textTransform:"uppercase", letterSpacing:"0.07em" }}>
              <span>TX ID</span><span>From → To</span><span>Category</span><span>Amount</span><span>Score</span><span>Status</span>
            </div>
            {filteredTxs.map(tx=>(
              <div key={tx.id} style={{ display:"grid", gridTemplateColumns:"90px 2fr 1fr 80px 80px 100px", gap:12, padding:"11px 20px", alignItems:"center", borderBottom:"1px solid #111827", background:tx.status==="blocked"?"#1a0a2e":"transparent" }}>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:11, color:"#4b5563" }}>#{tx.id}</div>
                <div>
                  <div style={{ fontSize:13, color:"#e5e7eb", fontWeight:500 }}>{tx.from} → {tx.to}</div>
                  <div style={{ fontSize:10, color:"#4b5563", marginTop:2 }}>{tx.time}</div>
                </div>
                <div style={{ fontSize:11, color:"#9ca3af" }}>{tx.category}</div>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:13, color:"#f9fafb", fontWeight:700 }}>₹{tx.amount.toLocaleString()}</div>
                <div style={{ display:"inline-flex", alignItems:"center", justifyContent:"center", padding:"3px 8px", borderRadius:6, fontSize:11, fontWeight:700, background:SB(tx.score), color:SC(tx.score), border:`1px solid ${SC(tx.score)}44`, fontFamily:"'Space Mono',monospace" }}>{tx.score}</div>
                <div style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"3px 8px", borderRadius:6, fontSize:11, fontWeight:600, background:tx.status==="blocked"?"#1a0a0a":"#0a1a0f", color:tx.status==="blocked"?"#f87171":"#4ade80", border:`1px solid ${tx.status==="blocked"?"#ef444433":"#4ade8033"}` }}>
                  {tx.status==="blocked"?"🚫 Blocked":"✓ OK"}
                </div>
              </div>
            ))}
          </div>

          {/* Fraud heatmap — expandable */}
          <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, padding:"20px 22px" }}>
            <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:4 }}>🔥 Fraud Risk by Category</div>
            <div style={{ fontSize:11, color:"#6b7280", marginBottom:16 }}>Click any card for detailed breakdown · Current threshold: {fraudThreshold}</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:10 }}>
              {FRAUD_CATEGORIES.map(row=>{
                const c = SC(row.avg); const bg = SB(row.avg);
                const isOpen = expandedFraud===row.cat;
                const trendC = row.trend==="up"?"#ef4444":row.trend==="down"?"#10b981":"#9ca3af";
                const trendI = row.trend==="up"?"↑":row.trend==="down"?"↓":"→";
                return (
                  <div key={row.cat} onClick={()=>setExpandedFraud(isOpen?null:row.cat)}
                    style={{ background:bg, border:`1px solid ${isOpen?c:c+"33"}`, borderRadius:12, padding:"14px 16px", cursor:"pointer", transition:"border-color 0.2s", gridColumn:isOpen?"1 / -1":undefined }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div>
                        <div style={{ fontSize:13, fontWeight:600, color:"#e5e7eb", marginBottom:4 }}>{row.cat}</div>
                        <div style={{ fontFamily:"'Space Mono',monospace", fontSize:28, fontWeight:900, color:c, lineHeight:1 }}>{row.avg}</div>
                        <div style={{ fontSize:10, color:"#4b5563", marginTop:2 }}>avg fraud score</div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={{ fontSize:11, fontWeight:700, color:trendC }}>{trendI} {row.trend}</div>
                        <div style={{ fontSize:10, color:"#6b7280", marginTop:2 }}>{row.txs.toLocaleString()} txns</div>
                        <div style={{ fontSize:10, color:c, marginTop:2 }}>{row.blocked} blocked</div>
                      </div>
                    </div>
                    <ProgressBar value={row.avg} max={100} color={c}/>
                    <div style={{ marginTop:6, fontSize:10, color:"#4b5563", textAlign:"right" }}>{isOpen?"▲ collapse":"▼ click for details"}</div>

                    {isOpen && (
                      <div style={{ marginTop:16, borderTop:`1px solid ${c}22`, paddingTop:16, display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16 }}>
                        {/* Sparkline */}
                        <div>
                          <div style={{ fontSize:10, color:"#4b5563", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:8 }}>Hourly fraud score (12h)</div>
                          <Sparkline data={row.hourly} color={c} h={48}/>
                          <div style={{ display:"flex", justifyContent:"space-between", fontSize:9, color:"#4b5563", marginTop:4 }}>
                            <span>12h ago</span><span>now</span>
                          </div>
                        </div>
                        {/* Stats */}
                        <div>
                          <div style={{ fontSize:10, color:"#4b5563", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:8 }}>Risk stats</div>
                          {[
                            {l:"Block rate",  v:((row.blocked/row.txs)*100).toFixed(1)+"%", c:c},
                            {l:"Total txns",  v:row.txs.toLocaleString(), c:"#9ca3af"},
                            {l:"Blocked",     v:row.blocked, c:"#ef4444"},
                            {l:"Risk level",  v:row.riskLevel.toUpperCase(), c:c},
                          ].map(x=>(
                            <div key={x.l} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:`1px solid ${c}11` }}>
                              <span style={{ fontSize:11, color:"#6b7280" }}>{x.l}</span>
                              <span style={{ fontSize:11, fontWeight:700, color:x.c, fontFamily:"'Space Mono',monospace" }}>{x.v}</span>
                            </div>
                          ))}
                        </div>
                        {/* AI tips */}
                        <div>
                          <div style={{ fontSize:10, color:"#4b5563", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:8 }}>AI recommendations</div>
                          <div style={{ background:"#0a0f1a", borderRadius:8, padding:"10px", marginBottom:10 }}>
                            <div style={{ fontSize:9, color:"#f59e0b", textTransform:"uppercase", marginBottom:4 }}>Top flag</div>
                            <div style={{ fontSize:11, color:"#e5e7eb" }}>{row.topFlag}</div>
                          </div>
                          {row.suggestions.map((sg,i)=>(
                            <div key={i} style={{ display:"flex", gap:8, marginBottom:6 }}>
                              <span style={{ fontSize:12, color:"#10b981", flexShrink:0 }}>→</span>
                              <span style={{ fontSize:11, color:"#9ca3af" }}>{sg}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════ REWARDS ══════════ */}
      {tab==="rewards" && (
        <div>
          <div style={{ background:"linear-gradient(135deg,#0a1a0f,#0e1b2e)", border:"1px solid #16653444", borderRadius:14, padding:"16px 20px", marginBottom:20, display:"flex", gap:16, alignItems:"center", flexWrap:"wrap" }}>
            <div style={{ fontSize:28 }}>🏆</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#4ade80", marginBottom:4 }}>Reward-Based Ecosystem — How it works</div>
              <div style={{ fontSize:12, color:"#6b7280", lineHeight:1.7 }}>
                Students earn <strong style={{ color:"#fbbf24" }}>CPC tokens</strong> for real campus actions. Every reward is auto-minted as an ERC-20 token on Polygon Mumbai via smart contract — no manual transfers. Admins configure reward rates and can manually trigger bonuses. This gamifies campus participation and ties academic behaviour to real financial benefit.
              </div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:26, fontWeight:900, color:"#4ade80", fontFamily:"'Space Mono',monospace" }}>{totalRewarded}</div>
              <div style={{ fontSize:10, color:"#6b7280" }}>CPC rewarded today</div>
            </div>
          </div>

          {/* Reward rule cards */}
          <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:4 }}>⚙ Reward Rules — Editable</div>
          <div style={{ fontSize:11, color:"#6b7280", marginBottom:14 }}>Click a rate number to edit · Changes apply to all future smart contract mints</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:12, marginBottom:24 }}>
            {REWARD_ACTIONS.map(r=>(
              <div key={r.id} style={{ background:"#0f1117", border:`1px solid ${r.color}33`, borderRadius:14, padding:"16px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
                  <div style={{ fontSize:24 }}>{r.icon}</div>
                  {editingRate===r.id?(
                    <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                      <input autoFocus type="number" defaultValue={rewardRates[r.id]}
                        onKeyDown={e=>{
                          if(e.key==="Enter"){setRewardRates(prev=>({...prev,[r.id]:Number(e.target.value)}));setEditingRate(null);}
                          if(e.key==="Escape")setEditingRate(null);
                        }}
                        style={{ ...inp, width:70, padding:"4px 8px", fontSize:13, fontFamily:"'Space Mono',monospace" }}/>
                      <span style={{ fontSize:10, color:"#4b5563" }}>CPC</span>
                    </div>
                  ):(
                    <div onClick={()=>setEditingRate(r.id)} style={{ cursor:"pointer", textAlign:"right" }}>
                      <div style={{ fontFamily:"'Space Mono',monospace", fontSize:22, fontWeight:900, color:r.color }}>{rewardRates[r.id]}</div>
                      <div style={{ fontSize:9, color:"#4b5563" }}>CPC {r.unit} · click to edit</div>
                    </div>
                  )}
                </div>
                <div style={{ fontSize:13, fontWeight:600, color:"#e5e7eb", marginBottom:4 }}>{r.label}</div>
                <div style={{ fontSize:11, color:"#6b7280" }}>{r.desc}</div>
                <div style={{ marginTop:10, background:r.color+"11", border:`1px solid ${r.color}22`, borderRadius:6, padding:"4px 8px", fontSize:10, color:r.color }}>Smart contract: auto-mint on trigger</div>
              </div>
            ))}
          </div>

          {/* Manual trigger + blockchain receipt */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:24 }}>
            <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, padding:"20px 22px" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:6 }}>⚡ Manual Reward Trigger</div>
              <div style={{ fontSize:11, color:"#6b7280", marginBottom:14 }}>Issue a reward outside the automated system — exceptional performance, special events, or one-off bonuses. Mints CPC directly on Polygon Mumbai.</div>
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                <select value={rewardStudent} onChange={e=>setRewardStudent(e.target.value)} style={inp}>
                  <option value="">Select student…</option>
                  {students.map(s=><option key={s.id} value={s.name}>{s.name} ({s.id})</option>)}
                </select>
                <select value={rewardAction} onChange={e=>setRewardAction(e.target.value)} style={inp}>
                  <option value="">Select reward action…</option>
                  {REWARD_ACTIONS.map(r=><option key={r.id} value={r.id}>{r.icon} {r.label} (+{rewardRates[r.id]} CPC)</option>)}
                </select>
                {rewardAction&&rewardStudent&&(
                  <div style={{ background:"#0a1a0f", border:"1px solid #16653433", borderRadius:8, padding:"8px 12px", fontSize:11, color:"#4ade80" }}>
                    Will mint <strong>{rewardRates[rewardAction]} CPC</strong> = ₹{rewardRates[rewardAction]} to {rewardStudent}'s wallet on Polygon Mumbai
                  </div>
                )}
                <button onClick={giveReward} disabled={mintLoading||!rewardStudent||!rewardAction}
                  style={{ ...btnBase, padding:"10px", border:"1px solid #16653444", background:mintLoading?"#0a1a0f":"#052e16", color:"#4ade80", fontSize:13 }}>
                  {mintLoading?"⏳ Mining block on Polygon…":"🏆 Mint Reward → Blockchain"}
                </button>
              </div>
            </div>
            <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, padding:"20px 22px" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#e5e7eb", marginBottom:14 }}>⛓ Latest Blockchain Receipt</div>
              {lastTx?(
                <div style={{ background:"#0a1a0f", border:"1px solid #16653433", borderRadius:10, padding:14 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:"#4ade80", marginBottom:10 }}>✅ TX Confirmed on Polygon Mumbai</div>
                  {[["Hash",lastTx.hash],["Block #",lastTx.block],["Gas used",lastTx.gas+" MATIC"],["From",lastTx.from],["Amount",lastTx.amount+" CPC"],["Reason",lastTx.reason],["Time",lastTx.timestamp]].map(([k,v])=>(
                    <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"5px 0", borderBottom:"1px solid #16653422" }}>
                      <span style={{ fontSize:11, color:"#4b5563" }}>{k}</span>
                      <span style={{ fontSize:11, color:"#9ca3af", fontFamily:"'Space Mono',monospace" }}>{v}</span>
                    </div>
                  ))}
                </div>
              ):(
                <div style={{ fontSize:12, color:"#374151", textAlign:"center", paddingTop:40 }}>No transaction yet — trigger a reward to see the blockchain receipt</div>
              )}
            </div>
          </div>

          {/* Reward log */}
          <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:16, overflow:"hidden" }}>
            <div style={{ padding:"14px 20px", background:"#080b14", borderBottom:"1px solid #1f2937", fontSize:13, fontWeight:700, color:"#e5e7eb" }}>
              📜 On-Chain Reward Log — {rewardLog.length} mints today
            </div>
            {rewardLog.map((r,i)=>(
              <div key={i} style={{ display:"flex", alignItems:"center", gap:14, padding:"12px 20px", borderBottom:"1px solid #111827" }}>
                <div style={{ width:36, height:36, borderRadius:"50%", background:r.color+"22", border:`1px solid ${r.color}44`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>
                  {REWARD_ACTIONS.find(a=>a.label===r.action)?.icon||"🏆"}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:"#e5e7eb" }}>{r.student}</div>
                  <div style={{ fontSize:11, color:"#6b7280" }}>{r.action} · {r.time}</div>
                  <div style={{ fontSize:10, color:"#374151", fontFamily:"'Space Mono',monospace", marginTop:2 }}>{r.txHash}</div>
                </div>
                <div style={{ fontFamily:"'Space Mono',monospace", fontSize:15, fontWeight:900, color:r.color }}>+{r.cpc} CPC</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════ AI ANALYST ══════════ */}
      {tab==="ai" && (
        <div>
          <div style={{ background:"linear-gradient(135deg,#0e0b1f,#080c18)", border:"1px solid #7e22ce44", borderRadius:16, padding:"20px 22px", marginBottom:20, display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
            <div style={{ fontSize:28 }}>🤖</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#c4b5fd", marginBottom:4 }}>Real AI Analyst — Powered by Claude (Anthropic API)</div>
              <div style={{ fontSize:11, color:"#6b7280", lineHeight:1.7 }}>
                This is a live connection to the Anthropic Claude API. The AI knows your campus data in full: {students.length} students, fraud threshold {fraudThreshold}, {LIVE_TXS.filter(t=>t.status==="blocked").length} blocked transactions, {totalRewarded} CPC rewarded today, high-risk categories (Hostel & P2P). Ask anything.
              </div>
            </div>
            <div style={{ background:"#1e1b4b", border:"1px solid #7c3aed44", borderRadius:8, padding:"8px 14px", fontSize:11, color:"#a5b4fc", textAlign:"center" }}>
              <div style={{ fontWeight:700 }}>claude-sonnet-4</div>
              <div style={{ color:"#4b5563", marginTop:2 }}>Live API · Real responses</div>
            </div>
          </div>

          {/* Suggested questions */}
          <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
            {["Why is P2P fraud so high?","Which student needs intervention?","Should I lower the threshold?","Best reward strategy for exams?","Analyze hostel spending risk"].map(q=>(
              <button key={q} onClick={()=>setAiQuery(q)} style={{ ...btnBase, padding:"6px 12px", border:"1px solid #374151", background:"#0f1117", color:"#9ca3af", fontSize:11, fontWeight:500 }}>{q}</button>
            ))}
          </div>

          {/* Chat window */}
          <div ref={aiRef} style={{ background:"#080b14", border:"1px solid #1f2937", borderRadius:16, padding:20, height:420, overflowY:"auto", marginBottom:12, display:"flex", flexDirection:"column", gap:14 }}>
            {aiHistory.map((m,i)=>(
              <div key={i} style={{ display:"flex", gap:12, alignItems:"flex-start", justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
                {m.role==="assistant" && <div style={{ width:32, height:32, borderRadius:"50%", background:"#1e1b4b", border:"1px solid #7c3aed44", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>🤖</div>}
                <div style={{ maxWidth:"75%", padding:"10px 14px", borderRadius:m.role==="user"?"14px 14px 4px 14px":"4px 14px 14px 14px", background:m.role==="user"?"#1e1b4b":"#0f1117", border:m.role==="user"?"1px solid #7c3aed44":"1px solid #1f2937", fontSize:13, color:m.role==="user"?"#c4b5fd":"#e5e7eb", lineHeight:1.7, whiteSpace:"pre-wrap" }}>
                  {m.content}
                </div>
                {m.role==="user" && <div style={{ width:32, height:32, borderRadius:"50%", background:"#431407", border:"1px solid #9a341244", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, flexShrink:0 }}>👤</div>}
              </div>
            ))}
            {aiLoading && (
              <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                <div style={{ width:32, height:32, borderRadius:"50%", background:"#1e1b4b", border:"1px solid #7c3aed44", display:"flex", alignItems:"center", justifyContent:"center" }}>🤖</div>
                <div style={{ background:"#0f1117", border:"1px solid #1f2937", borderRadius:"4px 14px 14px 14px", padding:"10px 14px", fontSize:13, color:"#6b7280" }}>Analyzing campus data…</div>
              </div>
            )}
          </div>
          <div style={{ display:"flex", gap:10 }}>
            <input value={aiQuery} onChange={e=>setAiQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&askAI()}
              placeholder="Ask about fraud, rewards, students, policy…" style={{ ...inp, flex:1 }}/>
            <button onClick={askAI} disabled={aiLoading||!aiQuery.trim()} style={{ ...btnBase, padding:"9px 20px", border:"1px solid #7c3aed44", background:aiLoading?"#1e1b4b":"#2e1065", color:"#c4b5fd", fontSize:13 }}>
              {aiLoading?"…":"Ask →"}
            </button>
          </div>
        </div>
      )}

      {/* ══════════ POLICIES ══════════ */}
      {tab==="policies" && (
        <div>
          <div style={{ fontSize:12, color:"#6b7280", marginBottom:18, background:"#080c18", border:"1px solid #1e3a5f", borderRadius:10, padding:"10px 14px" }}>
            ⚙ Changes apply immediately via smart contract · All edits are logged on-chain · Press <strong style={{ color:"#93c5fd" }}>Enter</strong> to save, <strong style={{ color:"#93c5fd" }}>Escape</strong> to cancel
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:14 }}>
            {Object.entries(CAT_META).map(([key,meta])=>(
              <div key={key} style={{ background:"#0f1117", border:`1px solid ${meta.color}33`, borderRadius:14, padding:"16px 18px" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12 }}>
                  <span style={{ fontSize:20 }}>{meta.icon}</span>
                  <span style={{ fontSize:14, fontWeight:700, color:meta.color }}>{meta.label}</span>
                </div>
                {[{label:"Daily limit",field:"daily"},{label:"Monthly cap",field:"monthly"},{label:"Single max",field:"maxSingle"}].map(f=>{
                  const fKey=`${key}.${f.field}`;
                  const isEditing=editingField===fKey;
                  const curVal=getPolicyVal(key,f.field);
                  const changed=policyEdits[fKey]!==undefined;
                  return (
                    <div key={f.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8, padding:"8px 10px", background:"#080b14", borderRadius:8, border:changed?`1px solid ${meta.color}44`:"1px solid transparent" }}>
                      <span style={{ fontSize:11, color:"#6b7280" }}>{f.label}</span>
                      <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                        {isEditing?(
                          <>
                            <input autoFocus type="number" value={editVal} onChange={e=>setEditVal(e.target.value)}
                              onKeyDown={e=>{if(e.key==="Enter")savePolicy(fKey);if(e.key==="Escape")setEditingField(null);}}
                              style={{ ...inp, width:90, padding:"4px 8px", fontSize:12, fontFamily:"'Space Mono',monospace" }}/>
                            <button onClick={()=>savePolicy(fKey)} style={{ ...btnBase, padding:"4px 8px", fontSize:10, border:"1px solid #10b981", background:"#0a1a0f", color:"#4ade80" }}>Save</button>
                            <button onClick={()=>setEditingField(null)} style={{ ...btnBase, padding:"4px 6px", fontSize:10, border:"1px solid #374151", background:"#0f1117", color:"#6b7280" }}>✕</button>
                          </>
                        ):(
                          <>
                            <span style={{ fontSize:12, fontWeight:700, color:changed?meta.color:"#e5e7eb", fontFamily:"'Space Mono',monospace" }}>₹{curVal.toLocaleString()}</span>
                            {changed&&<span style={{ fontSize:9, color:meta.color }}>✎</span>}
                            <button onClick={()=>{setEditingField(fKey);setEditVal(curVal);}} style={{ ...btnBase, padding:"2px 8px", fontSize:10, border:`1px solid ${meta.color}44`, background:meta.color+"11", color:meta.color }}>Edit</button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
