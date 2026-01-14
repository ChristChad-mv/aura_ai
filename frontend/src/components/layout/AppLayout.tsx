import { ThemeProvider } from "next-themes";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Outlet } from "react-router-dom";

export function AppLayout() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <SidebarProvider>
        <div className="min-h-screen flex w-full bg-gradient-to-br from-background via-background to-secondary/20">
          <AppSidebar />
          
          <div className="flex-1 flex flex-col h-screen">
            <DashboardHeader className="shrink-0" />
            <main className="flex-1 relative overflow-auto">
              <Outlet />
            </main>
          </div>
          
          <Toaster />
          <Sonner />
        </div>
      </SidebarProvider>
    </ThemeProvider>
  );
}