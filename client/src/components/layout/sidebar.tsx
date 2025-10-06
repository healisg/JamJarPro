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
  CreditCard,
  Calendar,
  BarChart,
  LogOut,
  TrendingUp,
  Calculator,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const [location, navigate] = useLocation();
  const { user, logoutMutation } = useAuth();

  const isSubscriptionTrial = user?.subscriptionStatus === 'free_trial';
  const trialDaysRemaining = user?.subscriptionEndDate 
    ? Math.max(0, Math.floor((new Date(user.subscriptionEndDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : 30;

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  // Navigation items - matching the dashboard sidebar
  const navItems = [
    {
      title: "Dashboard",
      href: "/app",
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
      icon: <TrendingUp className="h-5 w-5" />,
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
      {/* Mobile overlay with blur effect */}
      <div 
        className={cn(
          "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      {/* Sidebar */}
      <aside className={cn(
        "bg-white text-gray-800 flex flex-col w-[280px] h-full fixed z-50 transition-all duration-300 border-r border-gray-100",
        open ? "left-0" : "-left-[280px] lg:left-0"
      )}>
        {/* Logo and close button */}
        <div className="p-5 flex justify-between items-center border-b border-gray-100">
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

        {/* Navigation */}
        <nav className="py-4 flex-1 overflow-y-auto">
          <ul className="space-y-1">
            {navItems.map((item, index) => (
              <li key={index} className="px-4">
                <Link 
                  href={item.href} 
                  className={cn(
                    "flex items-center px-3 py-3 text-gray-700 hover:text-primary rounded-lg transition-colors font-medium",
                    location === item.href && "text-primary font-medium bg-primary/10"
                  )}
                  onClick={onClose}
                >
                  <span className="flex-shrink-0 mr-3">{item.icon}</span>
                  <span className="text-sm">{item.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Subscription Status */}
        <div className="px-4 py-4 border-t border-gray-100 mb-6">
          <div className="bg-primary/10 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-primary">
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
              className="w-full text-sm" 
              size="sm"
              onClick={() => {
                onClose();
                navigate('/pricing');
              }}
            >
              {isSubscriptionTrial ? 'Upgrade Now' : 'Manage Plan'}
            </Button>
          </div>
        </div>

        {/* Logout button */}
        <div className="px-4 pb-6 border-t border-gray-100">
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-destructive mt-4"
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