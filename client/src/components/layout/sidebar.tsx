import { useState } from "react";
import { useLocation } from "wouter";
import { Link } from "wouter";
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
  ChevronsLeft,
  ChevronsRight,
  Crown,
} from "lucide-react";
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

const navGroups = [
  {
    label: "Overview",
    color: "text-indigo-500",
    dotColor: "bg-indigo-500",
    activeBg: "bg-indigo-50",
    activeBorder: "border-indigo-200",
    activeText: "text-indigo-600",
    items: [
      { title: "Dashboard", href: "/app", icon: LayoutDashboard },
    ],
  },
  {
    label: "Finance",
    color: "text-emerald-500",
    dotColor: "bg-emerald-500",
    activeBg: "bg-emerald-50",
    activeBorder: "border-emerald-200",
    activeText: "text-emerald-600",
    items: [
      { title: "Gigs", href: "/gigs", icon: Calendar },
      { title: "Expenses", href: "/expenses", icon: DollarSign },
      { title: "Income", href: "/income", icon: TrendingUp },
      { title: "Budget", href: "/budget", icon: PiggyBank },
    ],
  },
  {
    label: "Planning",
    color: "text-amber-500",
    dotColor: "bg-amber-500",
    activeBg: "bg-amber-50",
    activeBorder: "border-amber-200",
    activeText: "text-amber-600",
    items: [
      { title: "Reports", href: "/reports", icon: BarChart },
      { title: "Taxes", href: "/taxes", icon: Calculator },
      { title: "Calendar", href: "/calendar", icon: CalendarDays },
      { title: "Documents", href: "/documents", icon: FileText },
    ],
  },
  {
    label: "Account",
    color: "text-pink-500",
    dotColor: "bg-pink-500",
    activeBg: "bg-pink-50",
    activeBorder: "border-pink-200",
    activeText: "text-pink-600",
    items: [
      { title: "Pricing", href: "/pricing", icon: CreditCard },
    ],
  },
];

export function Sidebar({ open, onClose, collapsed, onToggleCollapse }: SidebarProps) {
  const [location, navigate] = useLocation();
  const { user, logoutMutation } = useAuth();
  const [showSubCard, setShowSubCard] = useState(false);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const sidebarWidth = collapsed ? "w-[68px]" : "w-[270px]";

  return (
    <TooltipProvider delayDuration={0}>
      <>
        <div
          className={cn(
            "fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity lg:hidden",
            open ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
          onClick={onClose}
        />

        <aside
          className={cn(
            "bg-white text-gray-800 flex flex-col h-full fixed z-50 transition-all duration-300 border-r border-gray-200/60",
            sidebarWidth,
            open
              ? "left-0"
              : collapsed
                ? "-left-[68px] lg:left-0"
                : "-left-[270px] lg:left-0"
          )}
        >
          <div className={cn(
            "flex items-center border-b border-gray-100 shrink-0",
            collapsed ? "justify-center p-3" : "justify-between p-4"
          )}>
            {collapsed ? (
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[10px] flex items-center justify-center">
                <span className="text-white font-extrabold text-sm">J</span>
              </div>
            ) : (
              <>
                <Link href="/" className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-[10px] flex items-center justify-center">
                    <span className="text-white font-extrabold text-sm">J</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-gray-900 leading-none">JamJar Pro</div>
                    <div className="text-[10px] text-gray-400 mt-0.5">Freelancer Suite</div>
                  </div>
                </Link>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600 transition-colors lg:hidden"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2">
            {navGroups.map((group) => (
              <div key={group.label} className="mb-2">
                {collapsed ? (
                  <div className="flex flex-col items-center gap-0.5">
                    {group.items.map((item) => {
                      const isActive = location === item.href;
                      const Icon = item.icon;
                      return (
                        <Tooltip key={item.href}>
                          <TooltipTrigger asChild>
                            <Link
                              href={item.href}
                              className={cn(
                                "w-10 h-10 rounded-[10px] flex items-center justify-center transition-all duration-150",
                                isActive
                                  ? cn(group.activeBg, group.activeText, "border", group.activeBorder)
                                  : "text-gray-400 hover:bg-gray-100 hover:text-gray-600 border border-transparent"
                              )}
                              onClick={onClose}
                            >
                              <Icon className="h-[18px] w-[18px]" />
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent side="right" sideOffset={8}>
                            <p>{item.title}</p>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-gray-50/80 rounded-[10px] border border-gray-100/80 overflow-hidden">
                    <div className="px-3 pt-2 pb-1 flex items-center gap-1.5">
                      <div className={cn("w-[5px] h-[5px] rounded-full", group.dotColor)} />
                      <span className="text-[10px] font-bold text-gray-400 tracking-wider uppercase">
                        {group.label}
                      </span>
                    </div>
                    <div className="px-1.5 pb-1.5">
                      {group.items.map((item) => {
                        const isActive = location === item.href;
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-all duration-150 mb-0.5",
                              isActive
                                ? cn(group.activeBg, "border", group.activeBorder, group.activeText)
                                : "text-gray-500 hover:bg-gray-100/80 hover:text-gray-700 border border-transparent"
                            )}
                            onClick={onClose}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className={cn("text-[13px]", isActive ? "font-semibold" : "font-normal")}>
                              {item.title}
                            </span>
                            {isActive && (
                              <svg className="ml-auto h-3.5 w-3.5 opacity-60" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                                <polyline points="9 18 15 12 9 6" />
                              </svg>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>

          <div className="shrink-0 border-t border-gray-100">
            {collapsed ? (
              <div className="flex flex-col items-center gap-1 py-3">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => setShowSubCard(!showSubCard)}
                      className="relative w-10 h-10 rounded-[10px] flex items-center justify-center bg-indigo-50 text-indigo-500 hover:bg-indigo-100 transition-colors"
                    >
                      <Crown className="h-4 w-4" />
                      {showSubCard && (
                        <div className="absolute left-14 bottom-0 bg-white border border-gray-200 rounded-xl p-3 w-48 shadow-lg z-50">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-md flex items-center justify-center">
                              <Crown className="h-3 w-3 text-white" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-gray-900">JamJar Pro</div>
                              <div className="text-[10px] text-indigo-500">
                                {user?.subscriptionTier === "pro" ? "Active Plan" : "Free Tier"}
                              </div>
                            </div>
                          </div>
                          <Button
                            variant={user?.subscriptionTier === "pro" ? "outline" : "default"}
                            className="w-full text-xs h-7"
                            size="sm"
                            onClick={() => {
                              setShowSubCard(false);
                              onClose();
                              navigate("/subscription");
                            }}
                          >
                            {user?.subscriptionTier === "pro" ? "Manage Plan" : "Upgrade Now"}
                          </Button>
                        </div>
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    <p>Subscription</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleLogout}
                      disabled={logoutMutation.isPending}
                      className="w-10 h-10 rounded-[10px] flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-[18px] w-[18px]" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={8}>
                    <p>{logoutMutation.isPending ? "Logging out..." : "Logout"}</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            ) : (
              <div className="p-3">
                <div className="bg-white border border-gray-200 rounded-xl p-3 mb-2">
                  <div className="flex items-center gap-2 mb-2.5">
                    <div className="w-7 h-7 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center shrink-0">
                      <Crown className="h-3.5 w-3.5 text-white" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">JamJar Pro</div>
                      <div className="text-[10px] text-indigo-500 font-medium">
                        {user?.subscriptionTier === "pro" ? "Active Plan" : "Free Tier"}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full text-xs h-7 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-700"
                    size="sm"
                    onClick={() => {
                      onClose();
                      navigate("/subscription");
                    }}
                  >
                    {user?.subscriptionTier === "pro" ? "Manage Plan" : "Upgrade Now"}
                  </Button>
                </div>

                <button
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50/50 transition-colors w-full text-[13px]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{logoutMutation.isPending ? "Logging out..." : "Logout"}</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex items-center justify-center h-10 border-t border-gray-100 text-gray-400 hover:text-gray-600 hover:bg-gray-50 transition-colors shrink-0"
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </button>
        </aside>
      </>
    </TooltipProvider>
  );
}
