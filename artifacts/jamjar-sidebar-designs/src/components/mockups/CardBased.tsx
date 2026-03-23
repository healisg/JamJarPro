import { useState, type ReactElement } from "react";

const navGroups = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", icon: "grid" }],
  },
  {
    label: "Finance",
    items: [
      { title: "Gigs", icon: "calendar" },
      { title: "Expenses", icon: "dollar" },
      { title: "Income", icon: "trending-up" },
      { title: "Budget", icon: "piggy" },
    ],
  },
  {
    label: "Planning",
    items: [
      { title: "Reports", icon: "bar-chart" },
      { title: "Taxes", icon: "calculator" },
      { title: "Calendar", icon: "calendar-days" },
      { title: "Documents", icon: "file-text" },
    ],
  },
  {
    label: "Account",
    items: [{ title: "Pricing", icon: "credit-card" }],
  },
];

const groupColors: Record<string, { icon: string; bg: string; border: string }> = {
  Overview: { icon: "#6366f1", bg: "#eef2ff", border: "#c7d2fe" },
  Finance:  { icon: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
  Planning: { icon: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  Account:  { icon: "#db2777", bg: "#fdf2f8", border: "#fbcfe8" },
};

const icons: Record<string, ReactElement> = {
  grid: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>,
  calendar: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  dollar: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  "trending-up": <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
  piggy: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/></svg>,
  "bar-chart": <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
  calculator: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/></svg>,
  "calendar-days": <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  "file-text": <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  "credit-card": <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
  logout: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  chevronLeft: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>,
  chevronRight: <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>,
};

export default function CardBased() {
  const [activeItem, setActiveItem] = useState("Dashboard");
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const sidebarWidth = collapsed ? 64 : 270;

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc" }}>
      <nav style={{
        width: sidebarWidth,
        minWidth: sidebarWidth,
        background: "#ffffff",
        borderRight: "1px solid #e2e8f0",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition: "width 0.2s ease, min-width 0.2s ease",
      }}>

        {/* Header */}
        <div style={{
          padding: collapsed ? "18px 0" : "20px 18px 16px",
          borderBottom: "1px solid #f1f5f9",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
        }}>
          {!collapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 34, height: 34,
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                borderRadius: 10,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}>
                <span style={{ color: "white", fontWeight: 800, fontSize: 13 }}>J</span>
              </div>
              <div>
                <div style={{ color: "#0f172a", fontWeight: 700, fontSize: 14, lineHeight: 1 }}>JamJar Pro</div>
                <div style={{ color: "#94a3b8", fontSize: 10, marginTop: 3 }}>Freelancer Suite</div>
              </div>
            </div>
          )}

          {collapsed && (
            <div style={{
              width: 34, height: 34,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <span style={{ color: "white", fontWeight: 800, fontSize: 13 }}>J</span>
            </div>
          )}

          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              style={{
                width: 28, height: 28,
                display: "flex", alignItems: "center", justifyContent: "center",
                background: "transparent",
                border: "1px solid #e2e8f0",
                borderRadius: 7,
                cursor: "pointer",
                color: "#94a3b8",
                flexShrink: 0,
              }}
            >
              {icons.chevronLeft}
            </button>
          )}
        </div>

        {/* Nav items */}
        <div style={{ flex: 1, padding: collapsed ? "10px 6px" : "12px 12px", overflowY: "auto" }}>
          {collapsed ? (
            /* Collapsed: icon-only with colored dots for group separators */
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {navGroups.map((group) => (
                <div key={group.label}>
                  {group.items.map((item) => {
                    const isActive = activeItem === item.title;
                    const colors = groupColors[group.label];
                    return (
                      <div
                        key={item.title}
                        onClick={() => setActiveItem(item.title)}
                        title={item.title}
                        style={{
                          width: 40, height: 40,
                          margin: "1px auto",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          borderRadius: 9,
                          cursor: "pointer",
                          background: isActive ? colors.bg : "transparent",
                          border: isActive ? `1px solid ${colors.border}` : "1px solid transparent",
                          color: isActive ? colors.icon : "#64748b",
                          transition: "all 0.12s ease",
                        }}
                      >
                        {icons[item.icon]}
                      </div>
                    );
                  })}
                  <div style={{ height: 6 }} />
                </div>
              ))}
            </div>
          ) : (
            /* Expanded: full card groups */
            navGroups.map((group) => {
              const colors = groupColors[group.label];
              return (
                <div key={group.label} style={{ marginBottom: 10 }}>
                  <div style={{
                    background: "#f8fafc",
                    borderRadius: 10,
                    border: "1px solid #f1f5f9",
                    overflow: "hidden",
                  }}>
                    <div style={{ padding: "8px 12px 6px", display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 5, height: 5, borderRadius: "50%", background: colors.icon }} />
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        {group.label}
                      </span>
                    </div>
                    <div style={{ padding: "2px 6px 6px" }}>
                      {group.items.map((item) => {
                        const isActive = activeItem === item.title;
                        const isHovered = hoveredItem === item.title;
                        return (
                          <div
                            key={item.title}
                            onClick={() => setActiveItem(item.title)}
                            onMouseEnter={() => setHoveredItem(item.title)}
                            onMouseLeave={() => setHoveredItem(null)}
                            style={{
                              display: "flex", alignItems: "center", gap: 9,
                              padding: "8px 10px",
                              borderRadius: 8,
                              cursor: "pointer",
                              background: isActive ? colors.bg : isHovered ? "#f1f5f9" : "transparent",
                              border: isActive ? `1px solid ${colors.border}` : "1px solid transparent",
                              color: isActive ? colors.icon : "#64748b",
                              transition: "all 0.12s ease",
                              marginBottom: 1,
                            }}
                          >
                            <span style={{ flexShrink: 0 }}>{icons[item.icon]}</span>
                            <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400 }}>{item.title}</span>
                            {isActive && (
                              <svg style={{ marginLeft: "auto" }} width="14" height="14" fill="none" stroke={colors.icon} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                <polyline points="9 18 15 12 9 6"/>
                              </svg>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: collapsed ? "10px 6px" : "0 12px 16px", borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
          {collapsed ? (
            /* Collapsed footer: expand button + logout icon */
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <button
                onClick={() => setCollapsed(false)}
                title="Expand sidebar"
                style={{
                  width: 40, height: 40,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  border: "none",
                  borderRadius: 9,
                  cursor: "pointer",
                  color: "white",
                }}
              >
                {icons.chevronRight}
              </button>
              <div
                title="Logout"
                style={{
                  width: 40, height: 40,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  borderRadius: 9,
                  cursor: "pointer",
                  color: "#94a3b8",
                }}
              >
                {icons.logout}
              </div>
            </div>
          ) : (
            <>
              <div style={{
                background: "white",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "12px 14px",
                marginBottom: 8,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <div style={{
                    width: 28,
                    height: 28,
                    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    borderRadius: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    flexShrink: 0,
                  }}>
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                      <path d="M2 20h20M5 20l-2-10 5 5 4-8 4 8 5-5-2 10z"/>
                    </svg>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>JamJar Pro</div>
                    <div style={{ fontSize: 10, color: "#6366f1", fontWeight: 500 }}>Active Plan</div>
                  </div>
                </div>
                <button style={{
                  width: "100%",
                  padding: "6px 0",
                  borderRadius: 7,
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
              <div style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "8px 12px",
                borderRadius: 8,
                cursor: "pointer",
                color: "#94a3b8",
                fontSize: 13,
              }}>
                {icons["logout"]}
                <span>Logout</span>
              </div>
            </>
          )}
        </div>
      </nav>

      {/* Main content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f8fafc", minWidth: 0 }}>
        <div style={{
          padding: "14px 24px",
          background: "white",
          borderBottom: "1px solid #e2e8f0",
          display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600 }}>
              {navGroups.find((g) => g.items.some((i) => i.title === activeItem))?.label}
            </div>
            <h1 style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", margin: 0 }}>{activeItem}</h1>
          </div>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>March 2026</span>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#cbd5e1", fontSize: 13 }}>
          {activeItem} content area
        </div>
      </div>
    </div>
  );
}
