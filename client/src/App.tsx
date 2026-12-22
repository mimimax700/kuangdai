import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import NewsArticle from "@/pages/NewsArticle";
import Admin from "@/pages/Admin";
import { useEffect } from "react";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { LanguageProvider } from "./i18n";
import Home from "./pages/Home";
import { CredentialCategoryPage, CredentialsPage, ListingRoute, ProductDetailPage, ProductsPage, SimplePage } from "./pages/ContentPages";

function Router() {
  const [location] = useLocation();
  // SPA 内跳转时同步 canonical / og:url，避免始终指向首页。
  useEffect(() => {
    const url = `https://kuangdai.duckdns.org${location === "/" ? "/" : `${location}/`}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", url);
  }, [location]);
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/admin" component={Admin} />
    <Route path="/products/:slug" component={ProductDetailPage} />
    <Route path="/products" component={ProductsPage} />
    <Route path="/applications/:slug"><ListingRoute key="applications" kind="applications" /></Route>
    <Route path="/cases"><ListingRoute key="cases" kind="cases" /></Route>
    <Route path="/services"><ListingRoute key="services" kind="services" /></Route>
    <Route path="/news/:slug" component={NewsArticle} />
    <Route path="/news"><ListingRoute key="news" kind="news" /></Route>
    <Route path="/credentials/:slug" component={CredentialCategoryPage} />
    <Route path="/credentials" component={CredentialsPage} />
    <Route path="/factory"><SimplePage key="factory" kind="factory" /></Route>
    <Route path="/about"><SimplePage key="about" kind="about" /></Route>
    <Route path="/contact"><SimplePage key="contact" kind="contact" /></Route>
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><LanguageProvider><TooltipProvider><Toaster /><Router /></TooltipProvider></LanguageProvider></ThemeProvider></ErrorBoundary>;
}
