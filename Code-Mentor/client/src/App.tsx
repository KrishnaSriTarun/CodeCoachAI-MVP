import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import CodingPage from "@/pages/coding-page";
import LandingPage from "@/pages/landing-page";
import SubmissionsPage from "@/pages/submissions-page";
import SubmissionDetailPage from "@/pages/submission-detail-page";
import LeaderboardPage from "@/pages/leaderboard-page";
import CollabLobbyPage from "@/pages/collab-lobby-page";
import CollabPage from "@/pages/collab-page";
import NotFound from "@/pages/not-found";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  // For public routes that don't need auth, render immediately
  const publicRoutes = ["/practice", "/leaderboard", "/collaborate"];
  const isPublicRoute = publicRoutes.includes(location) || location.startsWith("/collab/");

  // Only show loading for the root route where we need to decide between landing/coding page
  if (isLoading && !isPublicRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <Switch>
      {/* Public routes - always accessible */}
      <Route path="/practice" component={CodingPage} />
      <Route path="/leaderboard" component={LeaderboardPage} />
      <Route path="/collaborate" component={CollabLobbyPage} />
      <Route path="/collab/:sessionId" component={CollabPage} />
      
      {/* Auth-dependent routes */}
      {!isAuthenticated ? (
        <Route path="/" component={LandingPage} />
      ) : (
        <>
          <Route path="/" component={CodingPage} />
          <Route path="/submissions" component={SubmissionsPage} />
          <Route path="/submissions/:id" component={SubmissionDetailPage} />
        </>
      )}
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="codequest-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
