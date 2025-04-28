import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { User, Session, AuthError, createClient } from "@supabase/supabase-js";
import { useToast } from "./use-toast";

// Create direct client instance to avoid possible configuration issues
const supabaseUrl = "https://ncmmcgkoxcvahbltyuot.supabase.co"; // Default demo project
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jbW1jZ2tveGN2YWhibHR5dW90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3MDU0MzY3NzQsImV4cCI6MjAyMTAxMjc3NH0.wQ97CgFUJPmzz_PuVrEjLlyBpJ9UCE03oM3R3LcNWZs";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Define the context type
type SupabaseAuthContextType = {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, userData?: any) => Promise<{ error: AuthError | null, user: User | null }>;
  signOut: () => Promise<{ error: AuthError | null }>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
};

// Create context
const SupabaseAuthContext = createContext<SupabaseAuthContextType | null>(null);

// Provider component
export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Initialize session and user
  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true);
      
      // Get initial session
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error("Error retrieving auth session:", error);
        toast({
          title: "Authentication Error",
          description: error.message,
          variant: "destructive",
        });
      }
      
      if (session) {
        setSession(session);
        setUser(session.user);
        
        // Also fetch user data from our API
        try {
          const response = await fetch("/api/user/supabase", {
            headers: {
              Authorization: `Bearer ${session.access_token}`
            }
          });
          
          if (!response.ok) {
            console.error("Failed to get user data from API");
          }
        } catch (err) {
          console.error("Error fetching user data:", err);
        }
      }
      
      setIsLoading(false);
      
      // Set up auth state listener
      const { data: authListener } = supabase.auth.onAuthStateChange(
        async (event, newSession) => {
          console.log("Auth state changed:", event);
          setSession(newSession);
          setUser(newSession?.user || null);
          
          if (newSession) {
            // Also update user data in our API
            try {
              await fetch("/api/user/supabase", {
                headers: {
                  Authorization: `Bearer ${newSession.access_token}`
                }
              });
            } catch (err) {
              console.error("Error updating user data:", err);
            }
          }
        }
      );
      
      // Clean up listener
      return () => {
        authListener.subscription.unsubscribe();
      };
    };
    
    initAuth();
  }, [toast]);

  // Sign in with email and password
  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) {
        toast({
          title: "Login Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }
      
      toast({
        title: "Login Successful",
        description: "Welcome back!",
      });
      
      return { error: null };
    } catch (err) {
      console.error("Unexpected error during sign in:", err);
      toast({
        title: "Login Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
      return { error: err as AuthError };
    }
  };

  // Sign up with email and password
  const signUp = async (email: string, password: string, userData?: any) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: userData
        }
      });
      
      if (error) {
        toast({
          title: "Registration Error",
          description: error.message,
          variant: "destructive",
        });
        return { error, user: null };
      }
      
      toast({
        title: "Registration Successful",
        description: "Welcome to JamJar!",
      });
      
      return { error: null, user: data.user };
    } catch (err) {
      console.error("Unexpected error during sign up:", err);
      toast({
        title: "Registration Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
      return { error: err as AuthError, user: null };
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        toast({
          title: "Logout Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }
      
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      
      return { error: null };
    } catch (err) {
      console.error("Unexpected error during sign out:", err);
      toast({
        title: "Logout Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
      return { error: err as AuthError };
    }
  };

  // Reset password
  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      
      if (error) {
        toast({
          title: "Password Reset Error",
          description: error.message,
          variant: "destructive",
        });
        return { error };
      }
      
      toast({
        title: "Password Reset Email Sent",
        description: "Check your email for the password reset link.",
      });
      
      return { error: null };
    } catch (err) {
      console.error("Unexpected error during password reset:", err);
      toast({
        title: "Password Reset Error",
        description: "An unexpected error occurred.",
        variant: "destructive",
      });
      return { error: err as AuthError };
    }
  };

  // Context value
  const value = {
    user,
    session,
    isLoading,
    signIn,
    signUp,
    signOut,
    resetPassword,
  };

  return (
    <SupabaseAuthContext.Provider value={value}>
      {children}
    </SupabaseAuthContext.Provider>
  );
}

// Custom hook to use the auth context
export function useSupabaseAuth() {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error("useSupabaseAuth must be used within a SupabaseAuthProvider");
  }
  return context;
}