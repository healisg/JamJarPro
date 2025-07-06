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
  PieChart,
  PiggyBank,
  CreditCard
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const [location, navigate] = useLocation();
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
          "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />
      {/* Sidebar - Updated to match Wise clean UI */}
      <aside className={cn(
        "bg-white text-gray-800 flex flex-col w-[280px] h-full fixed z-50 transition-all duration-300 border-r border-gray-100",
        open ? "left-0" : "-left-[280px] lg:left-0"
      )}>
        {/* Logo and close button - Simplified Wise-style */}
        <div className="p-5 flex justify-between items-center">
          <Link href="/" className="flex items-center">
            <span className="text-xl font-bold text-primary">JamJar Pro</span>
          </Link>
          <button 
            onClick={onClose} 
            className="text-gray-400 hover:text-gray-600 transition-colors lg:hidden"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation - Simplified Wise-style menu */}
        <nav className="py-6 flex-1 overflow-y-auto">
          <ul className="space-y-4">
            <li>
              <Link 
                href="/" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <LayoutDashboard className="h-5 w-5 mr-3" />
                <span>Dashboard</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/gigs" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/gigs" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <CalendarDays className="h-5 w-5 mr-3" />
                <span>Gigs</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/expenses" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/expenses" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <DollarSign className="h-5 w-5 mr-3" />
                <span>Expenses</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/budget" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/budget" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <PiggyBank className="h-5 w-5 mr-3" />
                <span>Budget</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/calendar" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/calendar" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <CalendarDays className="h-5 w-5 mr-3" />
                <span>Calendar</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/documents" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/documents" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <FileText className="h-5 w-5 mr-3" />
                <span>Documents</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/reports" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/reports" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <PieChart className="h-5 w-5 mr-3" />
                <span>Reports</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/pricing" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/pricing" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <CreditCard className="h-5 w-5 mr-3" />
                <span>Pricing</span>
              </Link>
            </li>

            <li>
              <Link 
                href="/settings" 
                className={cn(
                  "flex items-center px-4 py-2 text-gray-700 hover:text-primary rounded-lg transition-colors",
                  location === "/settings" && "text-primary font-medium bg-primary/5"
                )}
                onClick={onClose}
              >
                <Settings className="h-5 w-5 mr-3" />
                <span>Settings</span>
              </Link>
            </li>
          </ul>
        </nav>

        {/* Subscription Status - Simplified */}
        <div className="px-4 py-4 border-t border-gray-100 mb-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-900">
              {isSubscriptionTrial ? 'Free Trial' : 'Pro Plan'}
            </p>
            {isSubscriptionTrial && (
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                {trialDaysRemaining} days left
              </Badge>
            )}
          </div>
          <Button 
            variant={isSubscriptionTrial ? "default" : "outline"}
            className="w-full text-sm pt-[0px] pb-[0px] mt-[37px] mb-[37px]" 
            size="sm"
            onClick={() => {
              onClose();
              navigate('/subscription');
            }}
          >
            {isSubscriptionTrial ? 'Upgrade Now' : 'Manage Plan'}
          </Button>
        </div>
      </aside>
    </>
  );
}