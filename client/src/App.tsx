import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import NewsArticle from "@/pages/NewsArticle";
import Admin from "@/pages/Admin";
import { useEffect } from "react";
import { Route, Router as WouterRouter, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { isEnglishPath, LanguageProvider } from "./i18n";
import Home from "./pages/Home";
import { CredentialCategoryPage, CredentialsPage, ListingRoute, ProductDetailPage, ProductsPage, SimplePage } from "./pages/ContentPages";

function Router() {
  const [location] = useLocation();
  // SPA 内跳转时同步 canonical / og:url / hreflang，避免始终指向首页。
  // location 不含 /en 前缀（wouter base 已剥离），这里按当前语言拼回。
  useEffect(() => {
    if (location.startsWith("/admin")) return;
    // 直达深链接时 location 带尾斜杠（如 /products/steel-cord-belt/），
    // 先剥掉再统一补一个，避免 canonical 出现双斜杠 //。
    const clean = location.replace(/\/+$/, "");
    const bare = clean === "" ? "/" : `${clean}/`;
    const zhUrl = `https://kuangdai.duckdns.org${bare}`;
    const enUrl = `https://kuangdai.duckdns.org/en${bare}`;
    const current = isEnglishPath(window.location.pathname) ? enUrl : zhUrl;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", current);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", current);
    document.querySelector('link[rel="alternate"][hreflang="zh-CN"]')?.setAttribute("href", zhUrl);
    document.querySelector('link[rel="alternate"][hreflang="en"]')?.setAttribute("href", enUrl);
    document.querySelector('link[rel="alternate"][hreflang="x-default"]')?.setAttribute("href", zhUrl);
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
  // /en/* 用 wouter base="/en"：站内 Link 自动带英文前缀，路由表保持不变。
  const base = isEnglishPath(window.location.pathname) ? "/en" : "";
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><LanguageProvider><WouterRouter base={base}><TooltipProvider><Toaster /><Router /></TooltipProvider></WouterRouter></LanguageProvider></ThemeProvider></ErrorBoundary>;
}
