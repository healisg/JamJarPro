import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route } from "wouter";
import { useEffect, useState } from "react";

interface ProtectedRouteProps {
  path: string;
  component: () => React.JSX.Element;
}

export function ProtectedRoute({
  path,
  component: Component,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const [shouldRedirect, setShouldRedirect] = useState(false);
  
  // Add debugging to track auth state
  console.log(`Protected route [${path}] - User:`, user ? `ID: ${user.id}` : 'null', "Loading:", isLoading);

  useEffect(() => {
    if (!isLoading && !user) {
      setShouldRedirect(true);
    } else if (user) {
      setShouldRedirect(false);
    }
  }, [user, isLoading]);

  return (
    <Route path={path}>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : shouldRedirect ? (
        <Redirect to="/auth" />
      ) : user ? (
        <Component />
      ) : (
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
    </Route>
  );
}
