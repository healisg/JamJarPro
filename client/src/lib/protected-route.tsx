import { useContext, useEffect } from "react";
import { AuthContext } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { useLocation } from "wouter";

interface ProtectedRouteProps {
  path: string;
  component: () => React.JSX.Element;
}

declare global {
  interface Window {
    Userback?: any;
  }
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const authContext = useContext(AuthContext);
  const [location] = useLocation();

  const user = authContext?.user;
  const isLoading = authContext?.isLoading ?? true;

  useEffect(() => {
    if (!isLoading && !user) {
      window.location.href = '/auth';
    }
  }, [user, isLoading]);

  useEffect(() => {
    if (!user) return;

    window.Userback = window.Userback || {};
    window.Userback.access_token = "A-XPOrts7w25fQxzybNDlET9EKj";
    window.Userback.user_data = {
      id: String(user.id),
      info: {
        name: user.username,
        email: user.email,
      },
    };

    if (!document.getElementById("userback-script")) {
      const s = document.createElement("script");
      s.id = "userback-script";
      s.async = true;
      s.src = "https://static.userback.io/widget/v1.js";
      (document.head || document.body).appendChild(s);
    }
  }, [user]);

  if (!authContext || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
