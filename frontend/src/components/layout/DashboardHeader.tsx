import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Sparkles, User, LogOut, Menu, GraduationCap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useUserInfo } from "@/hooks/useUserInfo";
import { useSidebar } from "@/components/ui/sidebar";
import { format } from "date-fns";
import { UserInfo } from '../../hooks/useUserInfo';

interface DashboardHeaderProps {
  className?: string;
}

export function DashboardHeader({ className }: DashboardHeaderProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { signOut } = useAuth();
  const { userInfo, isLoading, getInitials } = useUserInfo();
  const { toggleSidebar } = useSidebar();

  const handleDisconnect = async () => {
    await signOut();
    toast({
      title: "Disconnected",
      description: "You have been logged out successfully.",
    });
    navigate("/login");
  };

  const handleProfile = () => {
    navigate("/profile");
  };

  const memberSince = userInfo?.created_at 
    ? format(new Date(userInfo.created_at), 'MMM yyyy')
    : '';

  return (
    <header className={`h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 ${className || ''}`}>
      <div className="flex items-center justify-between h-full px-4 md:px-6">
        {/* Left side with menu button and app name */}
        <div className="flex items-center gap-3">
          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden h-8 w-8 p-0"
            onClick={toggleSidebar}
          >
            <Menu className="h-4 w-4" />
            <span className="sr-only">Toggle menu</span>
          </Button>

          {/* App Name - hidden on small screens when sidebar is visible */}
          <div className="flex items-center gap-3 lg:hidden">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shadow-glow">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <h1 className="font-semibold text-xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Aura
            </h1>
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-4">
          {/* Study Mode Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/study")}
            className="h-8 px-3 gap-2 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors"
          >
            <GraduationCap className="h-4 w-4" />
            <span className="hidden sm:inline">Study Mode</span>
          </Button>
          
          <ThemeToggle />
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="relative h-8 w-8 rounded-full">
                <span className="font-medium">
                  {!isLoading && getInitials()} 
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <div className="flex flex-col space-y-2 p-2">
                <p className="text-sm font-medium leading-none">
                  {`${userInfo?.first_name} ${userInfo?.last_name}`}
                </p>
                <p className="text-xs leading-none text-muted-foreground">
                  {userInfo?.email || 'Loading...'}
                </p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleProfile} className="cursor-pointer">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleDisconnect} className="cursor-pointer text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Disconnect</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}