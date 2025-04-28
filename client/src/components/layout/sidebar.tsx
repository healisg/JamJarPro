import { useLocation } from "wouter";
import { JamJarLogo } from "@/components/ui/jamjar-logo";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { 
  XIcon, 
  LayoutDashboard, 
  CalendarDays, 
  DollarSign, 
  FileText, 
  Users, 
  Settings,
  PieChart
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const [location] = useLocation();
  const { user } = useAuth();
  
  const isSubscriptionTrial = user?.subscriptionStatus === 'free_trial';
  const trialDaysRemaining = user?.subscriptionEndDate 
    ? Math.max(0, Math.floor((new Date(user.subscriptionEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : 30;
  
  return (
    <>
      {/* Mobile overlay */}
      <div 
        className={cn(
          "fixed inset-0 z-40 bg-background/80 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <aside className={cn(
        "bg-sidebar-background text-sidebar-foreground flex flex-col w-64 h-full fixed z-50 transition-all duration-300 shadow-md",
        open ? "left-0" : "-left-64 lg:left-0"
      )}>
        {/* Logo and close button */}
        <div className="p-6 border-b border-sidebar-border flex justify-between items-center">
          <Link href="/" className="flex items-center">
            <JamJarLogo variant="light" size={32} />
            <span className="ml-3 text-xl font-semibold text-sidebar-foreground">JamJar</span>
          </Link>
          <button 
            onClick={onClose} 
            className="text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors lg:hidden"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        
        {/* Navigation */}
        <nav className="py-4 flex-1 overflow-y-auto">
          <ul className="space-y-1">
            <li>
              <Link 
                href="/" 
                className={cn("sidebar-link", location === "/" && "active")}
                onClick={onClose}
              >
                <LayoutDashboard className="h-5 w-5 mr-3" />
                <span>Dashboard</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/gigs" 
                className={cn("sidebar-link", location === "/gigs" && "active")}
                onClick={onClose}
              >
                <CalendarDays className="h-5 w-5 mr-3" />
                <span>Gigs</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/expenses" 
                className={cn("sidebar-link", location === "/expenses" && "active")}
                onClick={onClose}
              >
                <DollarSign className="h-5 w-5 mr-3" />
                <span>Expenses</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/invoices" 
                className={cn("sidebar-link", location === "/invoices" && "active")}
                onClick={onClose}
              >
                <FileText className="h-5 w-5 mr-3" />
                <span>Invoices</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/stats" 
                className={cn("sidebar-link", location === "/stats" && "active")}
                onClick={onClose}
              >
                <PieChart className="h-5 w-5 mr-3" />
                <span>Statistics</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/contacts" 
                className={cn("sidebar-link", location === "/contacts" && "active")}
                onClick={onClose}
              >
                <Users className="h-5 w-5 mr-3" />
                <span>Contacts</span>
              </Link>
            </li>
            
            <li>
              <Link 
                href="/settings" 
                className={cn("sidebar-link", location === "/settings" && "active")}
                onClick={onClose}
              >
                <Settings className="h-5 w-5 mr-3" />
                <span>Settings</span>
              </Link>
            </li>
          </ul>
        </nav>
        
        {/* Subscription Status */}
        <div className="p-6 border-t border-sidebar-border mt-auto">
          <div className="bg-sidebar-primary/10 rounded-lg p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-sidebar-primary">
                  {isSubscriptionTrial ? 'Free Trial' : 'Pro Plan'}
                </p>
                {isSubscriptionTrial && (
                  <p className="text-xs text-sidebar-foreground/70 mt-1">
                    {trialDaysRemaining} days remaining
                  </p>
                )}
              </div>
              {isSubscriptionTrial && (
                <Badge variant="secondary" className="bg-accent text-accent-foreground">Trial</Badge>
              )}
            </div>
            <Link href="/subscription" onClick={onClose}>
              <Button 
                className="mt-3 w-full bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90" 
                size="sm"
              >
                {isSubscriptionTrial ? 'Upgrade Plan' : 'Manage Subscription'}
              </Button>
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
