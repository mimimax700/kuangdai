import { useEffect } from "react";
import { Link, useRoute } from "wouter";
import { ArrowUpRight } from "lucide-react";
import { useSiteContent } from "@/lib/useSiteContent";
import NotFound from "@/pages/NotFound";
import { TranslateTree } from "@/i18n";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { isHtmlBody, sanitizeHtml } from "@/lib/richText";
import { applySeo, resolveArticleSeo } from "@/lib/seo";

const fallbackImage = "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp";
const legacyParagraphs = [
  "本文为企业网站的行业资讯示例结构，正式发布前应由企业技术人员根据实际规范、产品资料和专业意见审阅。",
  "在沟通输送方案时，可准备输送距离、带宽、带速、物料特性、倾角、环境条件及设备运行要求等信息。具体参数边界应以现场数据、适用标准和供需双方确认内容为准。",
  "矿山工况与项目条件各有差异，建议结合实际设备系统、检修计划和安全管理要求开展技术讨论，避免仅依据通用示例判断产品适用性。",
];

export default function NewsArticle() {
  const [, params] = useRoute("/news/:slug");
  const { site, fallback: defaultSiteContent, language, isLoading } = useSiteContent();
  const activeCompany = site.company ?? defaultSiteContent.company;
  const article = (site.news ?? defaultSiteContent.news).find((item) => item.slug === params?.slug);
  const siteSeoTitle = site.company?.seoTitle ?? defaultSiteContent.company.seoTitle;
  const siteSeoDescription = site.company?.seoDescription ?? defaultSiteContent.company.seoDescription;
  useEffect(() => {
    if (!article) return;
    // 微任务执行，确保覆盖语言切换时写入的站点默认标题/描述
    queueMicrotask(() => applySeo(resolveArticleSeo(article)));
    return () => applySeo({ title: siteSeoTitle, description: siteSeoDescription, keywords: "" });
  }, [article, siteSeoTitle, siteSeoDescription]);
  if (!article && isLoading) return <TranslateTree><div className="article-shell"><SiteHeader company={activeCompany} /><main className="article-main"><p className="article-lead">正在加载…</p></main><SiteFooter company={activeCompany} /></div></TranslateTree>;
  if (!article) return <NotFound />;
  const body = "body" in article && typeof article.body === "string" ? article.body.trim() : "";
  const richHtml = body && isHtmlBody(body) ? sanitizeHtml(body) : "";
  const paragraphs = body && !richHtml ? body.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean) : language === "en" ? [] : legacyParagraphs;
  const image = "image" in article && typeof article.image === "string" && article.image ? article.image : fallbackImage;

  return <TranslateTree><div className="article-shell">
    <SiteHeader company={activeCompany} />
    <main className="article-main">
      <div className="article-kicker"><span className="eyebrow">INDUSTRY INSIGHTS</span><span className="article-meta">{article.category} <span aria-hidden="true">/</span> {article.date}</span></div>
      <h1>{article.title}</h1>
      <p className="article-lead">{article.excerpt}</p>
      <div className="article-image"><img src={image} alt={language === "en" ? `${article.title} cover image` : `${article.title}封面图`} /></div>
      {"video" in article && typeof article.video === "string" && article.video && <div className="article-video"><video src={article.video} controls preload="metadata" playsInline aria-label={language === "en" ? `${article.title} video` : `${article.title}视频`} /></div>}
      <div className="article-body">
        {richHtml ? <div className="article-rich" dangerouslySetInnerHTML={{ __html: richHtml }} /> : paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}
        {!body && <div className="article-notice">正文内容待补充 · 请联系业务团队了解更多信息</div>}
        <Link className="button button-orange" href="/contact">联系业务团队 <ArrowUpRight size={17} /></Link>
      </div>
    </main>
    <SiteFooter company={activeCompany} />
  </div></TranslateTree>;
}
