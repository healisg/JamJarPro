
import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn, formatTimeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import Logo from "@/components/logo";
import {
  LayoutDashboard,
  Calendar,
  CalendarDays,
  DollarSign,
  FileText,
  Users,
  Settings,
  Menu,
  X,
  LogOut,
  BarChart,
  PiggyBank,
  CreditCard,
  Calculator,
} from "lucide-react";

interface SidebarProps {
  className?: string;
}

export default function Sidebar({ className }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Close sidebar on location change for mobile
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location]);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  // Navigation items - matching the first screenshot
  const navItems = [
    {
      title: "Dashboard",
      href: "/",
      icon: <LayoutDashboard className="h-5 w-5" />,
    },
    {
      title: "Gigs",
      href: "/gigs",
      icon: <Calendar className="h-5 w-5" />,
    },
    {
      title: "Expenses",
      href: "/expenses",
      icon: <DollarSign className="h-5 w-5" />,
    },
    {
      title: "Income",
      href: "/income",
      icon: <DollarSign className="h-5 w-5" />,
    },
    {
      title: "Budget",
      href: "/budget",
      icon: <PiggyBank className="h-5 w-5" />,
    },
    {
      title: "Reports",
      href: "/reports",
      icon: <BarChart className="h-5 w-5" />,
    },
    {
      title: "Taxes",
      href: "/taxes",
      icon: <Calculator className="h-5 w-5" />,
    },
    {
      title: "Calendar",
      href: "/calendar",
      icon: <CalendarDays className="h-5 w-5" />,
    },
    {
      title: "Documents",
      href: "/documents",
      icon: <FileText className="h-5 w-5" />,
    },
    {
      title: "Pricing",
      href: "/pricing",
      icon: <CreditCard className="h-5 w-5" />,
    },
    {
      title: "Diagrams",
      href: "/diagrams",
      icon: <FileText className="h-5 w-5" />,
    },
  ];

  return (
    <>
      {/* Mobile menu trigger */}
      <div className="fixed bottom-6 right-6 z-50 lg:hidden">
        <Button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="h-12 w-12 rounded-full p-0"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      {/* Mobile overlay with blur effect */}
      <div 
        className={cn(
          "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity lg:hidden",
          isMobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={() => setIsMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "bg-white dark:bg-sidebar-background border-r border-border w-64 fixed h-full z-50 transition-all duration-300 flex flex-col",
          isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          className
        )}
      >
        {/* Close button for mobile */}
        <div className="lg:hidden absolute top-4 right-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileOpen(false)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Logo and product name */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center">
            <Logo width={32} height={32} />
            <span className="ml-3 text-xl font-semibold text-foreground">JamJar Pro</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="py-4 flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {navItems.map((item, index) => (
              <li key={index} className="px-4">
                <Link href={item.href} 
                  className={cn(
                    "flex items-center text-muted-foreground hover:text-primary font-medium px-3 py-3 rounded-md transition-colors duration-200 w-full",
                    location === item.href &&
                      "text-primary bg-primary/10 dark:bg-primary/20"
                  )}
                  onClick={() => setIsMobileOpen(false)}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  <span className="ml-3 text-sm">{item.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Subscription status */}
        <div className="mt-auto p-6 border-t border-border">
          <div className="bg-primary/10 dark:bg-primary/20 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-primary">
                {user?.subscriptionStatus === "active"
                  ? "Premium Plan"
                  : "Free Trial"}
              </p>
              {user?.subscriptionStatus === "free_trial" && user?.trialEndsAt && (
                <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">
                  {new Date(user.trialEndsAt) > new Date()
                    ? `${Math.ceil((new Date(user.trialEndsAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} days left`
                    : "Trial expired"}
                </span>
              )}
            </div>
            <Button
              className="mt-3 w-full"
              size="sm"
              variant={user?.subscriptionStatus === "active" ? "outline" : "default"}
              onClick={() => setLocation("/pricing")}
            >
              {user?.subscriptionStatus === "active"
                ? "Manage Subscription"
                : "Upgrade Now"}
            </Button>
          </div>
        </div>
        
        {/* Logout button */}
        <div className="p-6 border-t border-border">
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
          >
            <LogOut className="h-5 w-5 mr-2" />
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </Button>
        </div>
      </aside>
    </>
  );
}
