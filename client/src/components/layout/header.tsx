import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { BellIcon, MenuIcon, SearchIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

export function Header({ title, onMenuClick }: HeaderProps) {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  
  // Set up initials for avatar fallback
  const initials = user?.fullName 
    ? user.fullName.split(' ').map(n => n[0]).join('').toUpperCase()
    : user?.username?.substring(0, 2).toUpperCase();
  
  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      // Force redirect to auth page after logout
      setLocation("/auth");
    } catch (error) {
      console.error("Logout error:", error);
      // Still redirect to auth page even if there's an error
      setLocation("/auth");
    }
  };
  
  return (
    <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
      <div className="flex justify-between items-center px-8 py-4">
        {/* Mobile menu & page title */}
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-4 lg:hidden text-gray-500" 
            onClick={onMenuClick}
          >
            <MenuIcon className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-medium text-gray-800">{title}</h1>
        </div>
        
        {/* User actions - simplified for better readability */}
        <div className="flex items-center space-x-3">
          {/* Simplified search */}
          <div className="relative hidden md:block">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input 
              type="text" 
              placeholder="Search..." 
              className="pl-9 w-56 bg-gray-50 border-gray-100 text-sm rounded-full"
            />
          </div>
          
          {/* Simplified notification bell */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="relative text-gray-500 hover:text-gray-800 hover:bg-gray-50"
              >
                <BellIcon className="h-5 w-5" />
                <Badge 
                  className="absolute -top-1 -right-1 w-4 h-4 p-0 flex items-center justify-center text-[10px] bg-primary text-white"
                >
                  3
                </Badge>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="text-gray-700">Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-gray-100" />
              <div className="max-h-80 overflow-y-auto">
                <div className="p-3 hover:bg-gray-50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm text-gray-800">New gig confirmed</p>
                  <p className="text-gray-600 text-xs mt-1">The Blue Note Jazz Club</p>
                  <p className="text-xs text-gray-500 mt-1">2 hours ago</p>
                </div>
                <div className="p-3 hover:bg-gray-50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm text-gray-800">Payment received</p>
                  <p className="text-gray-600 text-xs mt-1">Electric Tower - $750</p>
                  <p className="text-xs text-gray-500 mt-1">Yesterday</p>
                </div>
                <div className="p-3 hover:bg-gray-50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm text-gray-800">Booking inquiry</p>
                  <p className="text-gray-600 text-xs mt-1">Summer Festival</p>
                  <p className="text-xs text-gray-500 mt-1">2 days ago</p>
                </div>
              </div>
              <DropdownMenuSeparator className="bg-gray-100" />
              <DropdownMenuItem asChild className="text-primary">
                <Link href="/notifications">View all notifications</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* Simplified user menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="flex items-center space-x-2 px-2 text-gray-700 hover:bg-gray-50"
              >
                <Avatar className="w-8 h-8 border border-gray-100">
                  <AvatarImage src={user?.profileImage || ""} />
                  <AvatarFallback className="bg-gray-100 text-gray-800">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden md:flex flex-col items-start">
                  <span className="font-medium text-sm">
                    {user?.fullName || user?.username}
                  </span>
                  {user?.subscriptionTier === 'pro' && (
                    <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-purple-100 text-purple-700 border-0">
                      👑 Pro
                    </Badge>
                  )}
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[180px]">
              <DropdownMenuLabel className="text-gray-700">My Account</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-gray-100" />
              <DropdownMenuItem asChild className="text-gray-700">
                <Link href="/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-gray-700">
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-gray-700">
                <Link href="/subscription">Subscription</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-gray-100" />
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
