import { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
  UseMutationResult,
} from "@tanstack/react-query";
import { insertUserSchema, User } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<User, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  registerMutation: UseMutationResult<User, Error, RegisterData>;
};

type LoginData = {
  username: string;
  password: string;
};

const registerSchema = insertUserSchema.extend({
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type RegisterData = z.infer<typeof registerSchema>;

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      try {
        // Optimized fetch with faster timeout and immediate response handling
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Cache-Control": "no-cache"
          },
          body: JSON.stringify(credentials),
          credentials: "include",
          signal: AbortSignal.timeout(8000) // Increased timeout for better reliability
        });
        
        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || "Login failed. Please check your credentials and try again.");
        }
        return await res.json();
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error('Login timed out. Please check your connection and try again.');
        }
        throw error;
      }
    },
    onSuccess: (user: User) => {
      // Immediately set the user data in cache to avoid additional API calls
      queryClient.setQueryData(["/api/user"], user);
      
      // Preload critical data to improve perceived performance
      queryClient.prefetchQuery({
        queryKey: ["/api/gigs"],
        queryFn: () => fetch("/api/gigs", { credentials: "include" }).then(res => res.json())
      });
      
      toast({
        title: "Login successful",
        description: `Welcome back, ${user.username}!`,
      });
      
      // Fast navigation to dashboard
      window.location.href = '/';
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message || "Please check your credentials and try again.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterData) => {
      // Remove confirmPassword before sending to server
      const { confirmPassword, ...registerData } = data;
      
      
      try {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(registerData),
          credentials: "include"
        });
        
        
        
        let errorText = '';
        if (!response.ok) {
          try {
            const errorData = await response.json();
            
            errorText = errorData.error || "Unknown error";
          } catch (e) {
            console.error('Error parsing registration error response', e);
            errorText = await response.text() || "Unknown error";
          }
          
          throw new Error(errorText);
        }
        
        const userResponse = await response.json();
        
        return userResponse;
      } catch (error) {
        console.error('Registration request error:', error);
        throw error;
      }
    },
    onSuccess: (user: User) => {
      
      queryClient.setQueryData(["/api/user"], user);
      toast({
        title: "Registration successful",
        description: "Welcome to JamJar!",
      });
    },
    onError: (error: Error) => {
      console.error('Registration mutation error:', error);
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      // Clear cache immediately for instant UI feedback
      queryClient.setQueryData(["/api/user"], null);
      
      // Use optimized fetch with timeout for logout
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
        signal: AbortSignal.timeout(3000) // 3 second timeout
      });
    },
    onSuccess: () => {
      // Clear all query cache
      queryClient.clear();
      // Set user to null
      queryClient.setQueryData(["/api/user"], null);
      
      toast({
        title: "Logged out",
        description: "You have been logged out successfully.",
      });
      
      // Force redirect to auth page after a short delay
      setTimeout(() => {
        window.location.href = '/auth';
      }, 500);
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        registerMutation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Safe version that doesn't throw
export function useAuthSafe() {
  return useContext(AuthContext);
}
