import React, { ReactNode } from "react";
import { useLocation } from "wouter";
import Sidebar from "@/components/sidebar";
import Header from "@/components/header";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
  className?: string;
  pageTitle?: string;
}

export default function Layout({ children, className, pageTitle }: LayoutProps) {
  const [location] = useLocation();
  
  // Get page title based on current route if not provided
  const getTitle = () => {
    if (pageTitle) return pageTitle;
    
    switch (location) {
      case "/":
        return "Dashboard";
      case "/gigs":
        return "Gigs";
      case "/expenses":
        return "Expenses";
      case "/settings":
        return "Settings";
      case "/pricing":
        return "Pricing";
      case "/subscribe":
        return "Subscription";
      default:
        return "JamJar";
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Sidebar />
      
      <main className="flex-1 lg:ml-64 flex flex-col">
        <Header title={getTitle()} />
        
        <div className={cn("flex-1 p-6", className)}>
          {children}
        </div>
        
        {/* Footer */}
        <footer className="mt-auto border-t border-border py-6 px-6">
          <div className="flex flex-col lg:flex-row justify-between items-center">
            <div className="flex items-center mb-4 lg:mb-0">
              <span className="text-sm text-muted-foreground">© {new Date().getFullYear()} JamJar. All rights reserved.</span>
            </div>
            <div className="flex space-x-4">
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Privacy Policy</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Terms of Service</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Help Center</a>
              <a href="#" className="text-sm text-muted-foreground hover:text-primary">Contact Us</a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
