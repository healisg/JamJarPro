import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { 
  XIcon, 
  LayoutDashboard, 
  CalendarDays, 
  DollarSign, 
  FileText, 
  PiggyBank,
  CreditCard,
  Calendar,
  BarChart,
  LogOut,
  TrendingUp,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Crown,
  Sparkles,
  Users,
  UserSquare2,
  Inbox,
  Share2,
} from "lucide-react";
import { useIsRosterArtist } from "@/hooks/use-roster";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavGroup {
  label: string;
  items: {
    title: string;
    href: string;
    icon: React.ReactNode;
    badgeCount?: number;
  }[];
}

export function Sidebar({ open, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const [location, navigate] = useLocation();
  const { user, logoutMutation } = useAuth();
  const { isRosterArtist } = useIsRosterArtist();
  const isManager = user?.subscriptionTier === 'manager';
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1023px)");
    const handler = (e: MediaQueryListEvent | MediaQueryList) => setIsMobile(e.matches);
    handler(mql);
    mql.addEventListener("change", handler as (e: MediaQueryListEvent) => void);
    return () => mql.removeEventListener("change", handler as (e: MediaQueryListEvent) => void);
  }, []);

  const isCollapsed = collapsed && !isMobile;

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const { data: unreadData } = useQuery<{ count: number }>({
    queryKey: ['/api/notifications/unread-count'],
    enabled: !!user,
    refetchInterval: 30000,
  });
  const unreadCount = unreadData?.count ?? 0;

  const toolsItems: NavGroup['items'] = [
    { title: "Calendar", href: "/calendar", icon: <CalendarDays className="h-5 w-5" /> },
    { title: "Documents", href: "/documents", icon: <FileText className="h-5 w-5" /> },
    { title: "Contacts", href: "/contacts", icon: <Users className="h-5 w-5" /> },
    { title: "Band Roster", href: "/band-roster", icon: <UserSquare2 className="h-5 w-5" /> },
  ];
  if (isRosterArtist) {
    toolsItems.push({
      title: "Shared Hub",
      href: "/shared-hub",
      icon: <Share2 className="h-5 w-5" />,
      badgeCount: unreadCount,
    });
  }

  const navGroups: NavGroup[] = [
    {
      label: "OVERVIEW",
      items: [
        { title: "Dashboard", href: "/app", icon: <LayoutDashboard className="h-5 w-5" /> },
      ],
    },
    {
      label: "BUSINESS",
      items: [
        { title: "Gigs", href: "/gigs", icon: <Calendar className="h-5 w-5" /> },
        { title: "Reports", href: "/reports", icon: <BarChart className="h-5 w-5" /> },
        { title: "Taxes", href: "/taxes", icon: <Calculator className="h-5 w-5" /> },
      ],
    },
    {
      label: "FINANCES",
      items: [
        { title: "Expenses", href: "/expenses", icon: <DollarSign className="h-5 w-5" /> },
        { title: "Income", href: "/income", icon: <TrendingUp className="h-5 w-5" /> },
        { title: "Budget", href: "/budget", icon: <PiggyBank className="h-5 w-5" /> },
      ],
    },
    {
      label: "TOOLS",
      items: toolsItems,
    },
    ...(isManager ? [{
      label: "MANAGER",
      items: [
        { title: "Submissions", href: "/manager/submissions", icon: <Inbox className="h-5 w-5" />, badgeCount: unreadCount },
      ],
    }] : []),
    {
      label: "ACCOUNT",
      items: [
        { title: "Pricing", href: "/pricing", icon: <CreditCard className="h-5 w-5" /> },
      ],
    },
  ];

  const userInitial = (user?.fullName || user?.username || "U").charAt(0).toUpperCase();

  return (
    <TooltipProvider delayDuration={0}>
      {/* Mobile overlay */}
      <div 
        className={cn(
          "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />

      {/* Sidebar */}
      <aside className={cn(
        "bg-sidebar text-sidebar-foreground flex flex-col h-full fixed z-50 transition-all duration-300 border-r border-border",
        isCollapsed ? "w-[72px]" : "w-[260px]",
        open ? "left-0" : isCollapsed ? "-left-[72px] lg:left-0" : "-left-[260px] lg:left-0"
      )}>
        {/* Header */}
        <div className={cn(
          "flex items-center border-b border-border h-16 flex-shrink-0",
          isCollapsed ? "justify-center px-2" : "justify-between px-5"
        )}>
          {!isCollapsed && (
            <Link href="/" className="flex items-center">
              <img src="/jjp-logo-horizontal.png" alt="JamJar Pro" className="h-9 object-contain dark:hidden" />
              <img src="/jjp-logo-horizontal-white.png" alt="JamJar Pro" className="h-9 object-contain hidden dark:block" />
            </Link>
          )}
          <button 
            onClick={onClose} 
            className="text-muted-foreground hover:text-foreground transition-colors lg:hidden"
          >
            <XIcon className="h-5 w-5" />
          </button>
          <button
            onClick={onToggleCollapse}
            className={cn(
              "hidden lg:flex items-center justify-center w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors",
              isCollapsed && "mx-auto"
            )}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="py-3 flex-1 overflow-y-auto">
          {navGroups.map((group, groupIndex) => (
            <div key={groupIndex} className={cn("mb-2", groupIndex > 0 && "mt-1")}>
              {!isCollapsed && (
                <div className="px-5 py-2">
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {group.label}
                  </span>
                </div>
              )}
              {isCollapsed && groupIndex > 0 && (
                <div className="mx-4 my-2 border-t border-border" />
              )}
              <ul className="space-y-0.5">
                {group.items.map((item, itemIndex) => {
                  const isActive = location === item.href;
                  const showBadge = (item.badgeCount ?? 0) > 0;
                  const badgeLabel = (item.badgeCount ?? 0) > 99 ? '99+' : String(item.badgeCount ?? 0);
                  const linkContent = (
                    <Link 
                      href={item.href} 
                      className={cn(
                        "flex items-center rounded-lg transition-colors font-medium relative",
                        isCollapsed ? "justify-center mx-2 px-0 py-3" : "mx-3 px-3 py-2.5",
                        isActive 
                          ? "text-primary bg-primary/10" 
                          : "text-muted-foreground hover:text-primary hover:bg-muted"
                      )}
                      onClick={onClose}
                    >
                      <span className="flex-shrink-0 relative">
                        {item.icon}
                        {showBadge && isCollapsed && (
                          <span
                            className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center"
                            data-testid={`badge-unread-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                          >
                            {badgeLabel}
                          </span>
                        )}
                      </span>
                      {!isCollapsed && (
                        <>
                          <span className="text-sm ml-3 flex-1">{item.title}</span>
                          {showBadge && (
                            <span
                              className="ml-auto min-w-[18px] h-[18px] px-1.5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center"
                              data-testid={`badge-unread-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                            >
                              {badgeLabel}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  );

                  if (isCollapsed) {
                    return (
                      <li key={itemIndex}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            {linkContent}
                          </TooltipTrigger>
                          <TooltipContent side="right" sideOffset={8}>
                            {item.title}
                          </TooltipContent>
                        </Tooltip>
                      </li>
                    );
                  }

                  return <li key={itemIndex}>{linkContent}</li>;
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom section */}
        <div className="flex-shrink-0 border-t border-border">
          {/* Profile Section */}
          <div className={cn("px-3 pt-3", isCollapsed && "px-2")}>
            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    href="/profile"
                    onClick={onClose}
                    className="flex items-center justify-center w-full"
                  >
                    {user?.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt={user.fullName || user.username || "Profile"}
                        className="w-9 h-9 rounded-full object-cover border-2 border-border hover:border-primary transition-colors"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold border-2 border-border hover:border-primary transition-colors">
                        {userInitial}
                      </div>
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {user?.fullName || user?.username || "Profile"}
                </TooltipContent>
              </Tooltip>
            ) : (
              <Link
                href="/profile"
                onClick={onClose}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted transition-colors group"
              >
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.fullName || user.username || "Profile"}
                    className="w-9 h-9 rounded-full object-cover border-2 border-border group-hover:border-primary transition-colors flex-shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold border-2 border-border group-hover:border-primary transition-colors flex-shrink-0">
                    {userInitial}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {user?.fullName || user?.username || "User"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">View profile</p>
                </div>
              </Link>
            )}
          </div>

          {/* Subscription Status */}
          <div className={cn("px-3 pt-3", isCollapsed && "px-2")}>
            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => { onClose(); navigate('/subscription'); }}
                    className={cn(
                      "w-full flex items-center justify-center rounded-full p-3",
                      "bg-primary/10 text-primary ring-1 ring-border shadow-sm backdrop-blur-sm",
                      "hover:bg-primary/15 hover:text-primary transition-colors"
                    )}
                  >
                    {user?.subscriptionTier === 'pro' 
                      ? <Crown className="h-5 w-5" /> 
                      : <Sparkles className="h-5 w-5" />
                    }
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {user?.subscriptionTier === 'pro' ? 'JamJar Pro — Manage Plan' : 'Free Tier — Upgrade'}
                </TooltipContent>
              </Tooltip>
            ) : (
              <div className="rounded-2xl border border-border bg-card/70 px-3 py-3 shadow-sm backdrop-blur-sm">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-border">
                      {user?.subscriptionTier === 'pro' ? <Crown className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    </span>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Current Plan
                    </p>
                  </div>
                  <span className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium ring-1",
                    user?.subscriptionTier === 'pro'
                      ? "bg-primary/10 text-primary ring-border"
                      : "bg-muted text-muted-foreground ring-border"
                  )}>
                    {user?.subscriptionTier === 'pro' ? 'Pro' : 'Free'}
                  </span>
                </div>
                <div className="mb-3 flex items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">
                    JamJar Pro
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                    Unlimited gigs
                  </span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">
                    Advanced features
                  </span>
                </div>
                <Button 
                  variant="outline"
                  className="mt-3 w-full rounded-full border-border bg-background/60 text-xs font-medium shadow-sm hover:bg-muted" 
                  size="sm"
                  onClick={() => { onClose(); navigate('/subscription'); }}
                >
                  {user?.subscriptionTier === 'pro' ? 'Manage Plan' : 'Upgrade Now'}
                </Button>
              </div>
            )}
          </div>

          {/* Logout */}
          <div className={cn("px-3 pb-4 pt-2", isCollapsed && "px-2")}>
            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-full text-muted-foreground hover:text-destructive"
                    onClick={handleLogout}
                    disabled={logoutMutation.isPending}
                  >
                    <LogOut className="h-5 w-5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                  {logoutMutation.isPending ? "Logging out..." : "Logout"}
                </TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="ghost"
                className="w-full justify-start text-muted-foreground hover:text-destructive"
                onClick={handleLogout}
                disabled={logoutMutation.isPending}
              >
                <LogOut className="h-5 w-5 mr-2" />
                {logoutMutation.isPending ? "Logging out..." : "Logout"}
              </Button>
            )}
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
