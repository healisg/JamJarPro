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

const navGroups = [
  { label: "Overview", items: [navItems[0]], color: "#6366f1", bg: "#eef2ff", border: "#c7d2fe" },
  { label: "Finance", items: navItems.slice(1, 5), color: "#059669", bg: "#ecfdf5", border: "#a7f3d0" },
  { label: "Planning", items: navItems.slice(5, 9), color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  { label: "Account", items: [navItems[9]], color: "#db2777", bg: "#fdf2f8", border: "#fbcfe8" },
];

function icon(name: string, size = 18): ReactElement {
  const props = { width: size, height: size, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24" };
  const m: Record<string, ReactElement> = {
    grid: <svg {...props}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>,
    calendar: <svg {...props}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    dollar: <svg {...props}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
    "trending-up": <svg {...props}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>,
    piggy: <svg {...props}><path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/></svg>,
    "bar-chart": <svg {...props}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>,
    calculator: <svg {...props}><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/></svg>,
    "calendar-days": <svg {...props}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    "file-text": <svg {...props}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
    "credit-card": <svg {...props}><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>,
    logout: <svg {...props}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    crown: <svg {...props} width={14} height={14}><path d="M2 20h20M5 20l-2-10 5 5 4-8 4 8 5-5-2 10z"/></svg>,
  };
  return m[name] ?? <svg {...props}><circle cx="12" cy="12" r="10"/></svg>;
}

function MinimalIconRail() {
  const [active, setActive] = useState("Dashboard");
  const [hovered, setHovered] = useState<string | null>(null);
  const [showSub, setShowSub] = useState(true);

  return (
    <div style={{ display: "flex", height: "100%", fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc" }}>
      <nav style={{ width: 64, background: "#fff", borderRight: "1px solid #e2e8f0", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 16, paddingBottom: 16, position: "relative" }}>
        <div style={{ width: 36, height: 36, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12, flexShrink: 0 }}>
          <span style={{ color: "white", fontWeight: 800, fontSize: 14 }}>J</span>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2, width: "100%", alignItems: "center", overflowY: "auto" }}>
          {navItems.map((item) => {
            const isActive = active === item.title;
            const isHov = hovered === item.title;
            return (
              <div key={item.title} onClick={() => setActive(item.title)} onMouseEnter={() => setHovered(item.title)} onMouseLeave={() => setHovered(null)}
                style={{ position: "relative", width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: isActive ? "#6366f1" : "#94a3b8", background: isActive ? "#eef2ff" : isHov ? "#f1f5f9" : "transparent", transition: "all 0.15s ease", flexShrink: 0 }}>
                {icon(item.icon, 20)}
                {(isHov || isActive) && (
                  <div style={{ position: "absolute", left: 52, background: "#1e293b", color: "white", fontSize: 12, fontWeight: 500, padding: "4px 8px", borderRadius: 6, whiteSpace: "nowrap", zIndex: 100, pointerEvents: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.15)" }}>
                    {item.title}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, borderTop: "1px solid #e2e8f0", paddingTop: 10, width: "100%", flexShrink: 0 }}>
          <div onClick={() => setShowSub(!showSub)} title="JamJar Pro" style={{ position: "relative", width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", background: "#eef2ff", color: "#6366f1" }}>
            {icon("crown", 14)}
            {showSub && (
              <div style={{ position: "absolute", left: 52, bottom: 0, background: "white", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, width: 180, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", zIndex: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <div style={{ width: 22, height: 22, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>{icon("crown", 12)}</div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#0f172a" }}>JamJar Pro</div>
                    <div style={{ fontSize: 10, color: "#6366f1" }}>Active Plan</div>
                  </div>
                </div>
                <button style={{ width: "100%", padding: "6px 0", borderRadius: 6, background: "#eef2ff", border: "1px solid #c7d2fe", color: "#4f46e5", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Manage Plan</button>
              </div>
            )}
          </div>
          <div style={{ width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#94a3b8" }} title="Logout">{icon("logout", 20)}</div>
        </div>
      </nav>
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "16px 24px", background: "white", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 18, fontWeight: 600, color: "#0f172a", margin: 0 }}>{active}</h1>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>JamJar Pro</span>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 14 }}>{active} content area</div>
      </div>
    </div>
  );
}

function DarkPro() {
  const [active, setActive] = useState("Dashboard");
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", height: "100%", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <nav style={{ width: 240, background: "#0f172a", display: "flex", flexDirection: "column", padding: "0 0 16px 0" }}>
        <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)", marginBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, background: "linear-gradient(135deg, #a78bfa, #7c3aed)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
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
            const isActive = active === item.title;
            const isHov = hovered === item.title;
            return (
              <div key={item.title} onClick={() => setActive(item.title)} onMouseEnter={() => setHovered(item.title)} onMouseLeave={() => setHovered(null)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, cursor: "pointer", marginBottom: 2, background: isActive ? "rgba(139,92,246,0.18)" : isHov ? "rgba(255,255,255,0.05)" : "transparent", color: isActive ? "#a78bfa" : "#64748b", transition: "all 0.15s ease", borderLeft: isActive ? "2px solid #7c3aed" : "2px solid transparent" }}>
                <span style={{ flexShrink: 0 }}>{icon(item.icon)}</span>
                <span style={{ fontSize: 13.5, fontWeight: isActive ? 600 : 400, color: isActive ? "#c4b5fd" : isHov ? "#94a3b8" : "#64748b" }}>{item.title}</span>
                {isActive && <span style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: "#7c3aed" }} />}
              </div>
            );
          })}
        </div>
        <div style={{ padding: "12px 12px 0", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(167,139,250,0.1))", border: "1px solid rgba(124,58,237,0.3)", borderRadius: 10, padding: "12px 14px", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
              <span style={{ color: "#a78bfa", fontSize: 12, fontWeight: 600 }}>👑 JamJar Pro</span>
            </div>
            <button style={{ width: "100%", padding: "7px 0", borderRadius: 7, background: "rgba(139,92,246,0.2)", border: "1px solid rgba(139,92,246,0.4)", color: "#c4b5fd", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Manage Plan</button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8, cursor: "pointer", color: "#475569" }}>
            {icon("logout")}
            <span style={{ fontSize: 13, fontWeight: 400 }}>Logout</span>
          </div>
        </div>
      </nav>
      <div style={{ flex: 1, background: "#0f1729", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "14px 24px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 17, fontWeight: 600, color: "#e2e8f0", margin: 0 }}>{active}</h1>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#1e293b", fontSize: 14, opacity: 0.4 }}>{active} content area</div>
      </div>
    </div>
  );
}

function CardBased() {
  const [active, setActive] = useState("Dashboard");
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", height: "100%", fontFamily: "system-ui, -apple-system, sans-serif", background: "#f8fafc" }}>
      <nav style={{ width: 270, background: "#fff", borderRight: "1px solid #e2e8f0", display: "flex", flexDirection: "column", overflowY: "auto" }}>
        <div style={{ padding: "20px 18px 16px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ color: "white", fontWeight: 800, fontSize: 13 }}>J</span>
            </div>
            <div>
              <div style={{ color: "#0f172a", fontWeight: 700, fontSize: 14, lineHeight: 1 }}>JamJar Pro</div>
              <div style={{ color: "#94a3b8", fontSize: 10, marginTop: 3 }}>Freelancer Suite</div>
            </div>
          </div>
        </div>
        <div style={{ flex: 1, padding: "12px 12px" }}>
          {navGroups.map((group) => (
            <div key={group.label} style={{ marginBottom: 10 }}>
              <div style={{ background: "#f8fafc", borderRadius: 10, border: "1px solid #f1f5f9", overflow: "hidden" }}>
                <div style={{ padding: "8px 12px 6px", display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 5, height: 5, borderRadius: "50%", background: group.color }} />
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#94a3b8", letterSpacing: "0.08em", textTransform: "uppercase" as const }}>{group.label}</span>
                </div>
                <div style={{ padding: "2px 6px 6px" }}>
                  {group.items.map((item) => {
                    const isActive = active === item.title;
                    const isHov = hovered === item.title;
                    return (
                      <div key={item.title} onClick={() => setActive(item.title)} onMouseEnter={() => setHovered(item.title)} onMouseLeave={() => setHovered(null)}
                        style={{ display: "flex", alignItems: "center", gap: 9, padding: "8px 10px", borderRadius: 8, cursor: "pointer", background: isActive ? group.bg : isHov ? "#f1f5f9" : "transparent", border: isActive ? `1px solid ${group.border}` : "1px solid transparent", color: isActive ? group.color : "#64748b", transition: "all 0.12s ease", marginBottom: 1 }}>
                        <span style={{ flexShrink: 0 }}>{icon(item.icon, 16)}</span>
                        <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400 }}>{item.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding: "0 12px 16px", borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
          <div style={{ background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)", borderRadius: 12, padding: "14px 14px", marginBottom: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 14 }}>👑</span>
              <div>
                <div style={{ color: "white", fontSize: 12, fontWeight: 700 }}>JamJar Pro</div>
                <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 10 }}>Active subscription</div>
              </div>
            </div>
            <button style={{ width: "100%", padding: "7px 0", borderRadius: 7, background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.3)", color: "white", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Manage Plan</button>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: 8, cursor: "pointer", color: "#94a3b8", fontSize: 13 }}>
            {icon("logout", 16)}
            <span>Logout</span>
          </div>
        </div>
      </nav>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f8fafc" }}>
        <div style={{ padding: "14px 24px", background: "white", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2, textTransform: "uppercase" as const, letterSpacing: "0.06em", fontWeight: 600 }}>{navGroups.find(g => g.items.some(i => i.title === active))?.label}</div>
            <h1 style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", margin: 0 }}>{active}</h1>
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#cbd5e1", fontSize: 13 }}>{active} content area</div>
      </div>
    </div>
  );
}

const variants = [
  { name: "Minimal Icon Rail", description: "Ultra-narrow 64px icon rail with tooltips. Maximises content area. Linear / Vercel inspired.", Component: MinimalIconRail, color: "#6366f1" },
  { name: "Dark Pro", description: "Dark sidebar with vibrant purple accents. High contrast, premium feel.", Component: DarkPro, color: "#7c3aed" },
  { name: "Card-Based / Grouped", description: "Nav grouped into labelled sections (Finance, Planning, Account). Notion / Craft inspired.", Component: CardBased, color: "#059669" },
];

export default function SidebarMockups() {
  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", fontFamily: "system-ui, -apple-system, sans-serif", padding: 24 }}>
      <div style={{ maxWidth: 1600, margin: "0 auto" }}>
        <div style={{ marginBottom: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>JamJar Pro — Sidebar Design Alternatives</h1>
          <p style={{ fontSize: 14, color: "#64748b", margin: 0 }}>3 distinct directions to explore. Click nav items to see active states.</p>
        </div>
        <div style={{ display: "flex", gap: 20, alignItems: "stretch" }}>
          {variants.map((v) => (
            <div key={v.name} style={{ display: "flex", flexDirection: "column", borderRadius: 12, overflow: "hidden", border: "1px solid #e2e8f0", background: "white", boxShadow: "0 4px 24px rgba(0,0,0,0.06)", flex: "1 1 0", minWidth: 300 }}>
              <div style={{ padding: "16px 20px", background: "linear-gradient(135deg, #f8fafc, #f1f5f9)", borderBottom: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: v.color }} />
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{v.name}</h2>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>{v.description}</p>
              </div>
              <div style={{ height: 600 }}>
                <v.Component />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
