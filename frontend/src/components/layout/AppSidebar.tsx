import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { 
  MessageCircle, 
  Settings, 
  Puzzle, 
  Moon, 
  Sun,
  Sparkles,
  User,
  Store,
  FolderOpen,
  Brain
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { useIsMobile } from "@/hooks/use-mobile";

const navigationItems = [
  {
    title: "Chat",
    url: "/",
    icon: MessageCircle,
  },
  {
    title: "Library",
    url: "/library", 
    icon: FolderOpen,
  },
  {
    title: "Knowledge Base",
    url: "/knowledge-base",
    icon: Brain,
  },
  {
    title: "Marketplace", 
    url: "/marketplace",
    icon: Store,
  },
  {
    title: "Integrations", 
    url: "/integrations",
    icon: Puzzle,
  },
  {
    title: "Profile",
    url: "/profile",
    icon: User,
  },
  {
    title: "Settings",
    url: "/settings", 
    icon: Settings,
  },
];

export function AppSidebar() {
  const { state, setOpenMobile } = useSidebar();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const isMobile = useIsMobile();
  
  const isCollapsed = state === "collapsed";
  
  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  const handleNavClick = () => {
    // Fermer la sidebar sur mobile après navigation
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <Sidebar 
      collapsible="icon" 
      className="border-r border-border"
      variant="sidebar"
    >
      <SidebarHeader className="p-4 lg:p-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
            <img src="/logo.png" alt="Aura Logo" className="w-full h-full object-contain" />
          </div>
          {!isCollapsed && (
            <h1 className="font-semibold text-lg bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Aura
            </h1>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 lg:px-4">
        <SidebarMenu className="space-y-1 lg:space-y-2">
          {navigationItems.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <NavLink
                  to={item.url}
                  onClick={handleNavClick}
                  className={`nav-item transition-colors duration-200 rounded-lg p-3 lg:p-2 flex items-center gap-3 w-full text-left hover:bg-accent/50 ${
                    isActive(item.url) 
                      ? "nav-item-active bg-primary text-primary-foreground hover:bg-primary/90" 
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <item.icon className="w-5 h-5 shrink-0" />
                  {!isCollapsed && (
                    <span className="font-medium text-sm lg:text-base">{item.title}</span>
                  )}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>

        <div className="mt-auto pt-6 lg:pt-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-full justify-start gap-3 p-3 lg:p-2 rounded-lg hover:bg-accent/50"
          >
            {theme === "dark" ? (
              <Sun className="w-5 h-5 shrink-0" />
            ) : (
              <Moon className="w-5 h-5 shrink-0" />
            )}
            {!isCollapsed && (
              <span className="text-sm lg:text-base">
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </span>
            )}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}