import { Link } from "wouter";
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
  
  // Set up initials for avatar fallback
  const initials = user?.fullName 
    ? user.fullName.split(' ').map(n => n[0]).join('').toUpperCase()
    : user?.username.substring(0, 2).toUpperCase();
  
  const handleLogout = () => {
    logoutMutation.mutate();
  };
  
  return (
    <header className="bg-card border-b border-border sticky top-0 z-10">
      <div className="flex justify-between items-center px-6 py-4">
        {/* Mobile menu & page title */}
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="icon" 
            className="mr-4 lg:hidden" 
            onClick={onMenuClick}
          >
            <MenuIcon className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-semibold">{title}</h1>
        </div>
        
        {/* User actions */}
        <div className="flex items-center space-x-4">
          {/* Search */}
          <div className="relative hidden md:block">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input 
              type="text" 
              placeholder="Search..." 
              className="pl-9 w-64 bg-muted/50"
            />
          </div>
          
          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="relative"
              >
                <BellIcon className="h-5 w-5" />
                <Badge 
                  className="absolute -top-1 -right-1 w-4 h-4 p-0 flex items-center justify-center text-[10px] bg-accent"
                >
                  3
                </Badge>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                <div className="p-3 hover:bg-muted/50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm">New gig confirmed</p>
                  <p className="text-muted-foreground text-xs mt-1">The Blue Note Jazz Club</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">2 hours ago</p>
                </div>
                <div className="p-3 hover:bg-muted/50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm">Payment received</p>
                  <p className="text-muted-foreground text-xs mt-1">Electric Tower - $750</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">Yesterday</p>
                </div>
                <div className="p-3 hover:bg-muted/50 rounded-md cursor-pointer">
                  <p className="font-medium text-sm">Booking inquiry</p>
                  <p className="text-muted-foreground text-xs mt-1">Summer Festival</p>
                  <p className="text-xs text-muted-foreground/80 mt-1">2 days ago</p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/notifications">View all notifications</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="flex items-center space-x-2 px-2"
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.profileImage || ""} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium text-sm hidden md:block">
                  {user?.fullName || user?.username}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profile">Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/subscription">Subscription</Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
