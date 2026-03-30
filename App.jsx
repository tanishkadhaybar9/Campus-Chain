import { useState } from "react";
import Navbar from "./components/Navbar.jsx";
import HomePage from "./pages/HomePage.jsx";
import WalletPage from "./pages/WalletPage.jsx";
import PayPage from "./pages/PayPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import ChainPage from "./pages/ChainPage.jsx";
import FraudPage from "./pages/FraudPage.jsx";

export default function App() {
  const [page, setPage] = useState("home");

  const renderPage = () => {
    switch (page) {
      case "home":   return <HomePage setPage={setPage} />;
      case "wallet": return <WalletPage />;
      case "pay":    return <PayPage />;
      case "fraud":  return <FraudPage />;
      case "admin":  return <AdminPage />;
      case "chain":  return <ChainPage />;
      default:       return <HomePage setPage={setPage} />;
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#060810", color: "#f9fafb", fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Space+Mono:wght@400;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #060810; }
        input, select, button, textarea { font-family: 'Inter', sans-serif; }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.3;} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px);} to{opacity:1;transform:translateY(0);} }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: #0f1117; }
        ::-webkit-scrollbar-thumb { background: #374151; border-radius: 2px; }
        input[type=range] { accent-color: #7c3aed; }
        select option { background: #0f1117; }
      `}</style>
      <Navbar active={page} setPage={setPage} />
      <main style={{ animation: "fadeIn 0.3s ease" }} key={page}>
        {renderPage()}
      </main>
    </div>
  );
}
