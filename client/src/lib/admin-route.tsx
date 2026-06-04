/**
 * AdminRoute — renders children only when the logged-in user is the configured admin.
 * The server checks ADMIN_EMAIL env var; this component mirrors that on the client.
 *
 * REUSE: drop this file into any project that has GET /api/admin/check returning { isAdmin }.
 */
import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { AuthContext } from "@/hooks/use-auth";
import { Loader2, ShieldOff } from "lucide-react";
import { useLocation } from "wouter";

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const authContext = useContext(AuthContext);
  const [, navigate] = useLocation();

  const user = authContext?.user;
  const authLoading = authContext?.isLoading ?? true;

  const { data, isLoading: checkLoading } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
    queryFn: async () => {
      const res = await fetch("/api/admin/check", { credentials: "include" });
      if (!res.ok) return { isAdmin: false };
      return res.json();
    },
    enabled: !!user,
    staleTime: 60_000,
    retry: false,
  });

  if (authLoading || checkLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    window.location.href = "/auth";
    return null;
  }

  if (!data?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-muted-foreground">
        <ShieldOff className="h-12 w-12 opacity-40" />
        <p className="text-lg font-medium">Access restricted</p>
        <p className="text-sm">This area is only available to the site administrator.</p>
        <button
          onClick={() => navigate("/app")}
          className="mt-2 text-sm underline hover:text-foreground transition-colors"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
