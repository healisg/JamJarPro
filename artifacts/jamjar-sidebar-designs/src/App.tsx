import { useEffect, useState, type ComponentType } from "react";

import { modules as discoveredModules } from "./.generated/mockup-components";

type ModuleMap = Record<string, () => Promise<Record<string, unknown>>>;

function _resolveComponent(
  mod: Record<string, unknown>,
  name: string,
): ComponentType | undefined {
  const fns = Object.values(mod).filter(
    (v) => typeof v === "function",
  ) as ComponentType[];
  return (
    (mod.default as ComponentType) ||
    (mod.Preview as ComponentType) ||
    (mod[name] as ComponentType) ||
    fns[fns.length - 1]
  );
}

function PreviewRenderer({
  componentPath,
  modules,
}: {
  componentPath: string;
  modules: ModuleMap;
}) {
  const [Component, setComponent] = useState<ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    setComponent(null);
    setError(null);

    async function loadComponent(): Promise<void> {
      const key = `./components/mockups/${componentPath}.tsx`;
      const loader = modules[key];
      if (!loader) {
        setError(`No component found at ${componentPath}.tsx`);
        return;
      }

      try {
        const mod = await loader();
        if (cancelled) {
          return;
        }
        const name = componentPath.split("/").pop()!;
        const comp = _resolveComponent(mod, name);
        if (!comp) {
          setError(
            `No exported React component found in ${componentPath}.tsx\n\nMake sure the file has at least one exported function component.`,
          );
          return;
        }
        setComponent(() => comp);
      } catch (e) {
        if (cancelled) {
          return;
        }

        const message = e instanceof Error ? e.message : String(e);
        setError(`Failed to load preview.\n${message}`);
      }
    }

    void loadComponent();

    return () => {
      cancelled = true;
    };
  }, [componentPath, modules]);

  if (error) {
    return (
      <pre style={{ color: "red", padding: "2rem", fontFamily: "system-ui" }}>
        {error}
      </pre>
    );
  }

  if (!Component) return null;

  return <Component />;
}

function getBasePath(): string {
  return import.meta.env.BASE_URL.replace(/\/$/, "");
}

function getPreviewExamplePath(): string {
  const basePath = getBasePath();
  return `${basePath}/preview/ComponentName`;
}

const sidebarVariants = [
  {
    name: "Minimal Icon Rail",
    description: "Ultra-narrow 64px icon rail with tooltips on hover. Clean, maximises content area. Inspired by Linear / Vercel.",
    componentPath: "MinimalIconRail",
    color: "#6366f1",
  },
  {
    name: "Dark Pro",
    description: "Full-width dark sidebar with vibrant purple accents for active states. High contrast, premium feel.",
    componentPath: "DarkPro",
    color: "#7c3aed",
  },
  {
    name: "Card-Based / Grouped",
    description: "Nav items grouped into labelled categories (Finance, Planning, Account) with color-coded sections. Inspired by Notion / Craft.",
    componentPath: "CardBased",
    color: "#059669",
  },
];

function SidebarPreviewCard({
  variant,
  modules,
}: {
  variant: typeof sidebarVariants[number];
  modules: ModuleMap;
}) {
  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      borderRadius: 12,
      overflow: "hidden",
      border: "1px solid #e2e8f0",
      background: "white",
      boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
      flex: "1 1 0",
      minWidth: 300,
    }}>
      <div style={{
        padding: "16px 20px",
        background: "linear-gradient(135deg, #f8fafc, #f1f5f9)",
        borderBottom: "1px solid #e2e8f0",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <div style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: variant.color,
          }} />
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
            {variant.name}
          </h2>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>
          {variant.description}
        </p>
      </div>
      <div style={{ flex: 1, minHeight: 600 }}>
        <PreviewRenderer componentPath={variant.componentPath} modules={modules} />
      </div>
    </div>
  );
}

function Gallery() {
  return (
    <div style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      fontFamily: "system-ui, -apple-system, sans-serif",
      padding: "24px",
    }}>
      <div style={{ maxWidth: 1600, margin: "0 auto" }}>
        <div style={{ marginBottom: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", margin: "0 0 6px" }}>
            JamJar Pro — Sidebar Design Alternatives
          </h1>
          <p style={{ fontSize: 14, color: "#64748b", margin: 0 }}>
            3 distinct directions to explore. Click nav items to see active states.
          </p>
        </div>
        <div style={{
          display: "flex",
          gap: 20,
          alignItems: "stretch",
        }}>
          {sidebarVariants.map((variant) => (
            <SidebarPreviewCard
              key={variant.componentPath}
              variant={variant}
              modules={discoveredModules}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function getPreviewPath(): string | null {
  const basePath = getBasePath();
  const { pathname } = window.location;
  const local =
    basePath && pathname.startsWith(basePath)
      ? pathname.slice(basePath.length) || "/"
      : pathname;
  const match = local.match(/^\/preview\/(.+)$/);
  return match ? match[1] : null;
}

function App() {
  const previewPath = getPreviewPath();

  if (previewPath) {
    return (
      <PreviewRenderer
        componentPath={previewPath}
        modules={discoveredModules}
      />
    );
  }

  return <Gallery />;
}

export default App;
