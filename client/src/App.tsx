import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import NewsArticle from "@/pages/NewsArticle";
import Admin from "@/pages/Admin";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./i18n";
import Home from "./pages/Home";
import { ListingRoute, ProductDetailPage, ProductsPage, SimplePage } from "./pages/ContentPages";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/admin" component={Admin} />
    <Route path="/products/:slug" component={ProductDetailPage} />
    <Route path="/products" component={ProductsPage} />
    <Route path="/applications/:slug"><ListingRoute kind="applications" /></Route>
    <Route path="/cases"><ListingRoute kind="cases" /></Route>
    <Route path="/services"><ListingRoute kind="services" /></Route>
    <Route path="/news/:slug" component={NewsArticle} />
    <Route path="/news"><ListingRoute kind="news" /></Route>
    <Route path="/credentials"><ListingRoute kind="credentials" /></Route>
    <Route path="/factory"><SimplePage kind="factory" /></Route>
    <Route path="/about"><SimplePage kind="about" /></Route>
    <Route path="/contact"><SimplePage kind="contact" /></Route>
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><LanguageProvider><TooltipProvider><Toaster /><Router /></TooltipProvider></LanguageProvider></ThemeProvider></ErrorBoundary>;
}
