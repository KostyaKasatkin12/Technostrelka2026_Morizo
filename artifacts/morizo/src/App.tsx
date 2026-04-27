import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Layout from "@/components/layout";
import { ThemeProvider } from "@/components/theme-provider";
import Home from "@/pages/home";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import Catalog from "@/pages/quests/catalog";
import QuestDetail from "@/pages/quests/detail";
import QuestNew from "@/pages/quests/new";
import QuestEdit from "@/pages/quests/edit";
import PlaySession from "@/pages/play/session";
import Profile from "@/pages/profile";
import PublicProfile from "@/pages/profile/public";
import MyQuests from "@/pages/me/quests";
import Sessions from "@/pages/sessions";
import Teams from "@/pages/teams";
import TeamDetail from "@/pages/teams/detail";
import Leaderboard from "@/pages/leaderboard";
import Achievements from "@/pages/achievements";
import Moderation from "@/pages/moderation";
import AdminPanel from "@/pages/admin";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/quests" component={Catalog} />
        <Route path="/quests/new" component={QuestNew} />
        <Route path="/quests/:id" component={QuestDetail} />
        <Route path="/quests/:id/edit" component={QuestEdit} />
        <Route path="/play/:sessionId" component={PlaySession} />
        <Route path="/profile" component={Profile} />
        <Route path="/u/:userId" component={PublicProfile} />
        <Route path="/me/quests" component={MyQuests} />
        <Route path="/sessions" component={Sessions} />
        <Route path="/teams" component={Teams} />
        <Route path="/teams/:id" component={TeamDetail} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/achievements" component={Achievements} />
        <Route path="/moderation" component={Moderation} />
        <Route path="/admin" component={AdminPanel} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
