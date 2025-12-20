import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Home from "@/pages/Home";
import Quiz from "@/pages/Quiz";
import Leaderboard from "@/pages/Leaderboard";
import Profile from "@/pages/Profile";
import Friends from "@/pages/Friends";
import Admin from "@/pages/Admin";
import MindReading from "@/pages/MindReading";
import WhoSaidWhat from "@/pages/WhoSaidWhat";
import WhoSaidWhatHome from "@/pages/WhoSaidWhatHome";
import WhoSaidWhatPlay from "@/pages/WhoSaidWhatPlay";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/leaderboard" component={Leaderboard} />
      {isAuthenticated && (
        <>
          <Route path="/fan-quiz" component={Home} />
          <Route path="/quiz/:id" component={Quiz} />
          <Route path="/who-said-what" component={WhoSaidWhatHome} />
          <Route path="/who-said-what/play" component={WhoSaidWhatPlay} />
          <Route path="/who-said-what/:id" component={WhoSaidWhat} />
          <Route path="/mind-reading" component={MindReading} />
          <Route path="/profile" component={Profile} />
          <Route path="/friends" component={Friends} />
          <Route path="/admin" component={Admin} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;

