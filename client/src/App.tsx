import { lazy, Suspense, useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary from "./components/ErrorBoundary";
import { Splash } from "./components/Splash";
import { AppShell } from "./components/layout/AppShell";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "./_core/hooks/useAuth";
import NotFound from "./pages/NotFound";
import Welcome from "./pages/Welcome";

const Home = lazy(() => import("./pages/Home"));
const Search = lazy(() => import("./pages/Search"));
const TitleDetail = lazy(() => import("./pages/TitleDetail"));
const Library = lazy(() => import("./pages/Library"));
const Diary = lazy(() => import("./pages/Diary"));
const Stats = lazy(() => import("./pages/Stats"));
const Lists = lazy(() => import("./pages/Lists"));
const ListDetail = lazy(() => import("./pages/ListDetail"));
const Profile = lazy(() => import("./pages/Profile"));

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location]);
  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={Search} />
      <Route path="/title/:mediaType/:tmdbId" component={TitleDetail} />
      <Route path="/library" component={Library} />
      <Route path="/diary" component={Diary} />
      <Route path="/stats" component={Stats} />
      <Route path="/lists" component={Lists} />
      <Route path="/lists/:id" component={ListDetail} />
      <Route path="/profile" component={Profile} />
      <Route path="/privacidade" component={Privacy} />
      <Route path="/termos" component={Terms} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function PageFallback() {
  return (
    <div className="container space-y-4 pt-8">
      <div className="h-7 w-1/3 animate-pulse rounded-md bg-muted" />
      <div className="h-4 w-2/3 animate-pulse rounded-md bg-muted" />
      <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="aspect-[2/3] w-full animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}

function Gate() {
  const [location] = useLocation();
  const { user, loading } = useAuth();

  // Páginas legais são públicas: o Google precisa de as abrir sem login.
  if (LEGAL_PATHS.includes(location)) {
    return (
      <Suspense fallback={<Splash />}>
        {location === "/privacidade" ? <Privacy /> : <Terms />}
      </Suspense>
    );
  }

  if (loading) return <Splash />;
  if (!user) return <Welcome />;

  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Router />
      </Suspense>
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="system" switchable>
        <TooltipProvider>
          <Toaster position="top-center" richColors />
          <ScrollToTop />
          <Gate />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
const Privacy = lazy(() => import("./pages/Legal"));
const Terms = lazy(() =>
  import("./pages/Legal").then(module => ({ default: module.Terms }))
);

const LEGAL_PATHS = ["/privacidade", "/termos"];
