import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { useEffect } from "react";
import { Link } from "wouter";
import { getDefaultSiteContent } from "@/data/siteContent";
import { TranslateTree, useLanguage } from "@/i18n";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function NotFound() {
  const { language } = useLanguage();
  const defaultSiteContent = getDefaultSiteContent(language);
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);

  return <TranslateTree><div className="site-shell error-shell">
    <SiteHeader company={defaultSiteContent.company} />
    <main className="not-found-main">
      <p className="eyebrow"><span>404</span> PAGE NOT FOUND</p>
      <h1>这个页面暂时不可用。</h1>
      <p>你访问的地址可能已更改，或内容尚未发布。可以返回首页继续浏览产品与服务信息。</p>
      <div className="not-found-actions"><Link className="button button-dark" href="/"><ArrowLeft size={16} />返回官网首页</Link><Link className="text-link" href="/contact">联系业务团队 <ArrowUpRight size={17} /></Link></div>
      <div className="not-found-code">404 <span>·</span> MINING CONVEYOR SYSTEMS</div>
    </main>
    <SiteFooter company={defaultSiteContent.company} />
  </div></TranslateTree>;
}
