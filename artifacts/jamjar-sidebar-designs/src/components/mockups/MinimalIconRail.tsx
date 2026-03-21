import { useState, type ReactElement } from "react";

const navItems = [
  { title: "Dashboard", href: "/app", icon: "grid" },
  { title: "Gigs", href: "/gigs", icon: "calendar" },
  { title: "Expenses", href: "/expenses", icon: "dollar" },
  { title: "Income", href: "/income", icon: "trending-up" },
  { title: "Budget", href: "/budget", icon: "piggy" },
  { title: "Reports", href: "/reports", icon: "bar-chart" },
  { title: "Taxes", href: "/taxes", icon: "calculator" },
  { title: "Calendar", href: "/calendar", icon: "calendar-days" },
  { title: "Documents", href: "/documents", icon: "file-text" },
  { title: "Pricing", href: "/pricing", icon: "credit-card" },
];

const icons: Record<string, ReactElement> = {
  grid: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  ),
  calendar: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  ),
  dollar: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  "trending-up": (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
    </svg>
  ),
  piggy: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><circle cx="11" cy="11" r="1" fill="currentColor"/>
    </svg>
  ),
  "bar-chart": (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  ),
  calculator: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/>
    </svg>
  ),
  "calendar-days": (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><circle cx="7" cy="14" r="1" fill="currentColor"/><circle cx="12" cy="14" r="1" fill="currentColor"/><circle cx="17" cy="14" r="1" fill="currentColor"/>
    </svg>
  ),
  "file-text": (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
    </svg>
  ),
  "credit-card": (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  ),
  logout: (
    <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  "crown": (
    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M2 20h20M5 20l-2-10 5 5 4-8 4 8 5-5-2 10z"/>
    </svg>
  ),
};

export default function MinimalIconRail() {
  const [activeItem, setActiveItem] = useState("Dashboard");
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [showSubCard, setShowSubCard] = useState(true);

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc" }}>
      <nav style={{
        width: 64,
        background: "#ffffff",
        borderRight: "1px solid #e2e8f0",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        paddingTop: 16,
        paddingBottom: 16,
        gap: 4,
        position: "relative",
      }}>
        <div style={{
          width: 36,
          height: 36,
          background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
          borderRadius: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 12,
          flexShrink: 0,
        }}>
          <span style={{ color: "white", fontWeight: 800, fontSize: 14 }}>J</span>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, width: "100%", alignItems: "center", overflowY: "auto" }}>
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
                  position: "relative",
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: isActive ? "#6366f1" : "#94a3b8",
                  background: isActive ? "#eef2ff" : isHovered ? "#f1f5f9" : "transparent",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                }}
              >
                {icons[item.icon]}
                {(isHovered || isActive) && (
                  <div style={{
                    position: "absolute",
                    left: 52,
                    background: "#1e293b",
                    color: "white",
                    fontSize: 12,
                    fontWeight: 500,
                    padding: "4px 8px",
                    borderRadius: 6,
                    whiteSpace: "nowrap",
                    zIndex: 100,
                    pointerEvents: "none",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  }}>
                    {item.title}
                    <div style={{
                      position: "absolute",
                      left: -4,
                      top: "50%",
                      transform: "translateY(-50%)",
                      width: 0,
                      height: 0,
                      borderTop: "4px solid transparent",
                      borderBottom: "4px solid transparent",
                      borderRight: "4px solid #1e293b",
                    }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          borderTop: "1px solid #e2e8f0",
          paddingTop: 10,
          width: "100%",
          flexShrink: 0,
        }}>
          <div
            onClick={() => setShowSubCard(!showSubCard)}
            title="JamJar Pro — Manage subscription"
            style={{
              position: "relative",
              width: 40,
              height: 40,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              background: "#eef2ff",
              color: "#6366f1",
            }}
          >
            {icons["crown"]}
            {showSubCard && (
              <div style={{
                position: "absolute",
                left: 52,
                bottom: 0,
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: 12,
                width: 180,
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                zIndex: 200,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <div style={{
                    width: 22,
                    height: 22,
                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                  }}>
                    {icons["crown"]}
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#0f172a" }}>JamJar Pro</div>
                    <div style={{ fontSize: 10, color: "#6366f1" }}>Active Plan</div>
                  </div>
                </div>
                <button style={{
                  width: "100%",
                  padding: "6px 0",
                  borderRadius: 6,
                  background: "#eef2ff",
                  border: "1px solid #c7d2fe",
                  color: "#4f46e5",
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: "pointer",
                }}>
                  Manage Plan
                </button>
              </div>
            )}
          </div>

          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#94a3b8",
            }}
            title="Logout"
          >
            {icons["logout"]}
          </div>
        </div>
      </nav>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 24px", background: "white", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: "#0f172a", margin: 0 }}>{activeItem}</h1>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>JamJar Pro</span>
        </div>
        <div style={{ flex: 1, padding: 24, color: "#94a3b8", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 8 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", color: "#cbd5e1" }}>
            {icons[navItems.find(n => n.title === activeItem)?.icon ?? "grid"]}
          </div>
          <p style={{ margin: 0, fontWeight: 500 }}>{activeItem} content area</p>
        </div>
      </div>
    </div>
  );
}
