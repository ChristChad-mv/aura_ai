import React from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider } from '@/context/AuthContext';
import { PrivateRoute } from '@/components/auth/PrivateRoute';
import { Toaster } from '@/components/ui/toaster';
import { useTokenRefresh } from "@/hooks/useTokenRefresh";
import Index from "./pages/Index";
import Landing from "./pages/Landing";
import Marketplace from "./pages/Marketplace";
import Integrations from "./pages/Integrations";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import NotFound from "./pages/NotFound";
import OAuthCallback from "./pages/auth/OAuthCallback";
import AuthSuccess from "./pages/AuthSuccess";
import AuthError from "./pages/AuthError";
import StudyMode from "./pages/StudyMode";
import StudyMaterial from "./pages/StudyMaterial";
import Library from "./pages/Library";
import FolderView from "./pages/FolderView";
import KnowledgeBase from "./pages/KnowledgeBase";

const queryClient = new QueryClient();

// Main app content with routing and authentication
const AppContent = () => {
  useTokenRefresh(); // Enables automatic token refresh

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/landing" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/auth/callback" element={<OAuthCallback />} />

      {/* OAuth redirection pages */}
      <Route path="/auth/success" element={
        <PrivateRoute>
          <AuthSuccess />
        </PrivateRoute>
      } />
      <Route path="/auth/error" element={<AuthError />} />

      {/* Protected routes */}
      <Route path="/" element={
        <PrivateRoute>
          <AppLayout />
        </PrivateRoute>
      }>
        <Route index element={<Index />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="integrations" element={<Integrations />} />
        <Route path="knowledge-base" element={<KnowledgeBase />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="library" element={<Library />} />
        <Route path="library/folder/:folderId" element={<FolderView />} />
      </Route>

      {/* Study Mode routes - Full screen experience */}
      <Route path="/study" element={
        <PrivateRoute>
          <StudyMode />
        </PrivateRoute>
      } />
      <Route path="/study/:materialId" element={
        <PrivateRoute>
          <StudyMaterial />
        </PrivateRoute>
      } />

      {/* Catch-all route for 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

// App entry point with providers
const App = () => (
  <QueryClientProvider client={queryClient}>
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <TooltipProvider>
        <AuthProvider>
          <AppContent />
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </Router>
  </QueryClientProvider>
);

export default App;
