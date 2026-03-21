import { useState, type ReactElement } from "react";

const navItems = [
  { title: "Dashboard", icon: "grid" },
  { title: "Gigs", icon: "calendar" },
  { title: "Expenses", icon: "dollar" },
  { title: "Income", icon: "trending-up" },
  { title: "Budget", icon: "piggy" },
  { title: "Reports", icon: "bar-chart" },
  { title: "Taxes", icon: "calculator" },
  { title: "Calendar", icon: "calendar-days" },
  { title: "Documents", icon: "file-text" },
  { title: "Pricing", icon: "credit-card" },
];

const icons: Record<string, ReactElement> = {
  grid: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  ),
  calendar: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  dollar: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  "trending-up": (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  piggy: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/>
    </svg>
  ),
  "bar-chart": (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  ),
  calculator: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/>
    </svg>
  ),
  "calendar-days": (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  "file-text": (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/>
    </svg>
  ),
  "credit-card": (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  ),
  logout: (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
};

export default function DarkPro() {
  const [activeItem, setActiveItem] = useState("Dashboard");
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <nav style={{
        width: 240,
        background: "#0f172a",
        display: "flex",
        flexDirection: "column",
        padding: "0 0 16px 0",
      }}>
        <div style={{
          padding: "20px 20px 16px",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          marginBottom: 8,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32,
              height: 32,
              background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}>
              <span style={{ color: "white", fontWeight: 800, fontSize: 13 }}>J</span>
            </div>
            <div>
              <div style={{ color: "white", fontWeight: 700, fontSize: 14, lineHeight: 1 }}>JamJar Pro</div>
              <div style={{ color: "#a78bfa", fontSize: 10, marginTop: 3 }}>PRO PLAN</div>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "0 12px" }}>
          {navItems.map((item) => {
            const isActive = activeItem === item.title;
            const isHovered = hoveredItem === item.title;
            return (
              <div
                key={item.title}
                onClick={() => setActiveItem(item.title)}
                onMouseEnter={() => setHoveredItem(item.title)}
                onMouseLeave={() => setHoveredItem(null)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "9px 12px",
                  borderRadius: 8,
                  cursor: "pointer",
                  marginBottom: 2,
                  background: isActive
                    ? "rgba(139, 92, 246, 0.18)"
                    : isHovered
                    ? "rgba(255,255,255,0.05)"
                    : "transparent",
                  color: isActive ? "#a78bfa" : "#64748b",
                  transition: "all 0.15s ease",
                  position: "relative",
                  borderLeft: isActive ? "2px solid #7c3aed" : "2px solid transparent",
                }}
              >
                <span style={{ flexShrink: 0 }}>{icons[item.icon]}</span>
                <span style={{ fontSize: 13.5, fontWeight: isActive ? 600 : 400, color: isActive ? "#c4b5fd" : isHovered ? "#94a3b8" : "#64748b" }}>
                  {item.title}
                </span>
                {isActive && (
                  <span style={{
                    marginLeft: "auto",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "#7c3aed",
                  }} />
                )}
              </div>
            );
          })}
        </div>

        <div style={{ padding: "12px 12px 0", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{
            background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(167,139,250,0.1))",
            border: "1px solid rgba(124,58,237,0.3)",
            borderRadius: 10,
            padding: "12px 14px",
            marginBottom: 8,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "#a78bfa", fontSize: 12, fontWeight: 600 }}>👑 JamJar Pro</span>
            </div>
            <button style={{
              width: "100%",
              padding: "7px 0",
              borderRadius: 7,
              background: "rgba(139,92,246,0.2)",
              border: "1px solid rgba(139,92,246,0.4)",
              color: "#c4b5fd",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}>
              Manage Plan
            </button>
          </div>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 12px",
            borderRadius: 8,
            cursor: "pointer",
            color: "#475569",
          }}>
            {icons["logout"]}
            <span style={{ fontSize: 13, fontWeight: 400 }}>Logout</span>
          </div>
        </div>
      </nav>

      <div style={{ flex: 1, background: "#0f1729", display: "flex", flexDirection: "column" }}>
        <div style={{
          padding: "14px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.07)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <h1 style={{ fontSize: 17, fontWeight: 600, color: "#e2e8f0", margin: 0 }}>{activeItem}</h1>
          <div style={{
            fontSize: 12,
            color: "#475569",
            background: "rgba(255,255,255,0.05)",
            padding: "4px 10px",
            borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.08)",
          }}>
            March 2026
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
          <div style={{ color: "#1e293b", fontSize: 14, opacity: 0.4 }}>{activeItem} content area</div>
        </div>
      </div>
    </div>
  );
}
