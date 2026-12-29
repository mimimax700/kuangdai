import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, Award, Building2, Factory, FileCheck2, Mail, MapPin, Phone, ShieldCheck, Truck, X } from "lucide-react";
import { Link, useRoute } from "wouter";
import { type CredentialItem, type SiteContent } from "@/data/siteContent";
import { productSlug } from "@/lib/contentRoutes";
import { applySeo } from "@/lib/seo";
import { CREDENTIAL_CATEGORIES, credentialCategoryBySlug, groupCredentials, type CredentialCategorySlug } from "@/lib/credentials";
import NotFound from "@/pages/NotFound";
import { TranslateTree, useLanguage } from "@/i18n";
import { useSiteContent } from "@/lib/useSiteContent";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { InquiryForm } from "@/pages/Home";

type Kind = "applications" | "cases" | "factory" | "services" | "news" | "about" | "contact";

function useSite() {
  const { site, fallback, language, isLoading } = useSiteContent();
  return { site, defaultSiteContent: fallback, language, isLoading };
}

function PageFrame({ company, eyebrow, title, intro, children, backHref = "/", backLabel = "返回首页" }: { company: SiteContent["company"]; eyebrow: string; title: string; intro: string; children: ReactNode; backHref?: string; backLabel?: string }) {
  return <TranslateTree><div className="site-shell content-page-shell"><SiteHeader company={company} /><main className="content-page"><header className="content-page-heading"><Link className="content-page-back" href={backHref}><ArrowLeft size={15} /> {backLabel}</Link><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{intro}</p></header>{children}</main><SiteFooter company={company} /></div></TranslateTree>;
}

function ContentCard({ image, video, eyebrow, title, description, href, action }: { image?: string; video?: string; eyebrow?: string; title: string; description: string; href?: string; action?: string }) {
  const { language } = useLanguage();
  const media = video ? <div className="content-card-video"><video src={video} controls preload={href ? "none" : "metadata"} playsInline aria-label={language === "en" ? `${title} video` : `${title}视频`} /></div> : image ? <div className="content-card-image"><img src={image} alt={language === "en" ? `${title} image` : `${title}图片`} loading="lazy" /></div> : <div className="content-card-placeholder"><Building2 /></div>;
  const cardAction = action && (href && video ? <Link className="content-card-action" href={href}>{action}<ArrowUpRight size={15} /></Link> : <span className="content-card-action">{action}<ArrowUpRight size={15} /></span>);
  const content = <>{media}<div className="content-card-copy">{eyebrow && <small>{eyebrow}</small>}<h2>{title}</h2><p>{description}</p>{cardAction}</div></>;
  return <TranslateTree>{href && !video ? <Link className="content-card" href={href}>{content}</Link> : <article className="content-card">{content}</article>}</TranslateTree>;
}

type NewsItem = SiteContent["news"][number];

function formatNewsDate(date: string, language: string) {
  const match = date?.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return "";
  const [, year, month, day] = match;
  if (language === "en") {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[Number(month) - 1]} ${Number(day)}, ${year}`;
  }
  return `${year}年${Number(month)}月${Number(day)}日`;
}

function NewsCard({ item, featured = false }: { item: NewsItem; featured?: boolean }) {
  const { language } = useLanguage();
  const date = formatNewsDate(item.date, language);
  return <TranslateTree><Link className={featured ? "news-card news-card-featured" : "news-card"} href={`/news/${item.slug}`}>
    <div className="news-card-media">
      {item.image ? <img src={item.image} alt={language === "en" ? `${item.title} image` : `${item.title}图片`} loading="lazy" /> : <span className="news-card-placeholder"><Building2 /></span>}
      {featured && <span className="news-card-badge">最新资讯</span>}
    </div>
    <div className="news-card-copy">
      <div className="news-card-meta"><span className="news-card-category">{item.category}</span>{date && <time>{date}</time>}</div>
      <h2>{item.title.trim()}</h2>
      <p>{item.excerpt}</p>
      <span className="news-card-action">阅读文章<ArrowUpRight size={15} /></span>
    </div>
  </Link></TranslateTree>;
}

function ListingPage({ kind }: { kind: Exclude<Kind, "factory" | "about" | "contact"> }) {
  const { site, defaultSiteContent } = useSite();
  const company = site.company ?? defaultSiteContent.company;
  const cases = site.cases ?? defaultSiteContent.cases;
  const services = site.services ?? defaultSiteContent.services;
  const news = site.news ?? defaultSiteContent.news;
  const pages = site.pages ?? defaultSiteContent.pages;
  const eyebrows = { applications: "MINING APPLICATIONS", cases: "PROJECT REFERENCES", services: "SERVICE & SUPPORT", news: "INDUSTRY INSIGHTS" } as const;
  const config = { eyebrow: eyebrows[kind], title: pages[kind].title, intro: pages[kind].intro };
  let cards: ReactNode;
  if (kind === "applications") cards = <div className="content-card-grid">{pages.applications.cards.map((card, index) => <ContentCard key={index} eyebrow={card.eyebrow} title={card.title} description={card.description} href={card.href} action={card.action} />)}</div>;
  if (kind === "cases") cards = <div className="content-card-grid">{cases.map((item) => <ContentCard key={item.title} image={item.image} video={item.video} eyebrow={[item.customer, item.location].filter(Boolean).join(" · ")} title={item.title} description={item.description} />)}</div>;
  if (kind === "services") cards = <div className="content-service-list">{services.map((item) => <article key={item.number}><span>{item.number}</span><div><h2>{item.title}</h2><p>{item.text}</p></div><Truck /></article>)}</div>;
  if (kind === "news") cards = <div className="news-grid">{news.map((item, index) => <NewsCard key={item.slug} item={item} featured={index === 0} />)}</div>;
  return <PageFrame company={company} {...config}><section className="content-page-section">{cards}</section></PageFrame>;
}

export function ProductsPage() {
  const { site, defaultSiteContent, language } = useSite();
  const company = site.company ?? defaultSiteContent.company;
  const products = site.products?.length ? site.products : defaultSiteContent.products;
  const page = (site.pages ?? defaultSiteContent.pages).products;
  return <PageFrame company={company} eyebrow="PRODUCT CENTER" title={page.title} intro={page.intro}><section className="content-page-section"><div className="content-card-grid">{products.map((item, index) => <ContentCard key={`${item.name}-${index}`} image={item.image} video={item.video} eyebrow={item.tag || item.english} title={item.name} description={language === "en" ? `${item.spec} ${item.description}` : `${item.spec}。${item.description}`} href={`/products/${productSlug(item, index)}`} action="查看产品详情" />)}</div></section></PageFrame>;
}

export function ProductDetailPage() {
  const [, params] = useRoute("/products/:slug");
  const { site, defaultSiteContent, language, isLoading } = useSite();
  const company = site.company ?? defaultSiteContent.company;
  const products = site.products?.length ? site.products : defaultSiteContent.products;
  const product = products.find((item, index) => productSlug(item, index) === params?.slug);
  useEffect(() => {
    if (!product) return;
    applySeo({ title: product.seoTitle?.trim() || product.name, description: product.seoDescription?.trim() || product.spec, keywords: product.seoKeywords?.trim() ?? "" });
  }, [product]);
  if (!product && isLoading) return <PageFrame company={company} eyebrow="PRODUCT DETAIL" title="正在加载…" intro=""><section className="content-page-section" /></PageFrame>;
  if (!product) return <NotFound />;
  return <PageFrame company={company} eyebrow={product.tag || "PRODUCT DETAIL"} title={product.name} intro={product.spec}><section className="product-detail-layout">{(product.image || product.video) && <div className="product-detail-media">{product.image && <img src={product.image} alt={language === "en" ? `${product.name} - Shuipo mining conveyor belt` : `${product.name} - 水泊胶带矿用输送带`} />}{product.video && <video src={product.video} controls preload="metadata" playsInline aria-label={language === "en" ? `${product.name} product video` : `${product.name}产品视频`} />}</div>}<div><p className="product-detail-english">{product.english}</p><p>{product.description}</p><Link className="button button-orange" href="/contact">咨询产品详情 <ArrowUpRight size={16} /></Link></div></section><Link className="content-page-back bottom-back" href="/products"><ArrowLeft size={15} /> 返回产品列表</Link></PageFrame>;
}

export function SimplePage({ kind }: { kind: Extract<Kind, "factory" | "about" | "contact"> }) {
  // Hooks 必须无条件调用：站内跳转在 about/contact/factory 间切换时组件不重挂载，
  // 条件内再调 useSite 会改变 hooks 数量并触发 ErrorBoundary 报错页。
  const { site, defaultSiteContent, language } = useSite();
  const company = site.company ?? defaultSiteContent.company;
  if (kind === "about") return <PageFrame company={company} eyebrow="ABOUT THE COMPANY" title={company.name} intro={company.tagline}><section className="content-simple-panel"><Building2 /><p>{company.intro}</p><div className="content-contact-details"><span><MapPin />{company.location}</span><span><Phone />{company.phone}</span><span><Mail />{company.email}</span></div></section></PageFrame>;
  if (kind === "factory") {
    const factoryPage = site.factory ?? defaultSiteContent.factory;
    const galleryImages = Array.isArray(factoryPage.galleryImages) ? factoryPage.galleryImages.filter(Boolean) : [];
    return <PageFrame company={company} eyebrow="FACTORY & PEOPLE" title={factoryPage.title || defaultSiteContent.factory.title} intro={factoryPage.intro || defaultSiteContent.factory.intro}>
      <section className="factory-page-content">
        <div className="factory-page-overview">
          <div className="factory-page-copy"><Factory /><h2>{factoryPage.heading || defaultSiteContent.factory.heading}</h2><p>{factoryPage.description || defaultSiteContent.factory.description}</p><Link className="button button-orange" href="/contact">联系业务团队 <ArrowUpRight size={16} /></Link></div>
          <div className="factory-page-feature-media">{factoryPage.video ? <video src={factoryPage.video} poster={factoryPage.image || undefined} controls preload="metadata" playsInline aria-label="生产现场视频" /> : factoryPage.image ? <img src={factoryPage.image} alt={language === "en" ? "Production and manufacturing" : "生产现场与制造"} /> : <div className="factory-page-media-placeholder"><Factory /><span>生产现场图片或视频待上传</span></div>}</div>
        </div>
        {galleryImages.length > 0 && <div className="factory-page-gallery" aria-label="生产现场照片"><h2>生产现场照片</h2><div>{galleryImages.map((image, index) => <figure key={`${image}-${index}`}><img src={image} alt={language === "en" ? `Production floor photo ${index + 1}` : `生产现场照片 ${index + 1}`} loading="lazy" /></figure>)}</div></div>}
      </section>
    </PageFrame>;
  }
  const contactPage = (site.pages ?? defaultSiteContent.pages).contact;
  return <PageFrame company={company} eyebrow="CONTACT & INQUIRY" title={contactPage.title} intro={contactPage.intro}><section className="content-contact-layout"><div className="content-contact-details"><h2>{contactPage.cardTitle}</h2><p>{contactPage.cardText}</p><span><MapPin />{company.location}</span><span><Phone /><a href={`tel:${company.phone}`}>{company.phone}</a></span><span><Mail /><a href={`mailto:${company.email}`}>{company.email}</a></span></div><div className="contact-form-panel"><InquiryForm /></div></section></PageFrame>;
}

const credentialCategoryIcons: Record<CredentialCategorySlug, typeof Award> = {
  company: Award,
  "test-reports": FileCheck2,
  "quality-system": ShieldCheck,
};

function useCredentials() {
  const { site, defaultSiteContent, language } = useSite();
  return {
    company: site.company ?? defaultSiteContent.company,
    credentials: site.credentials ?? defaultSiteContent.credentials,
    page: (site.pages ?? defaultSiteContent.pages).credentials,
    language,
  };
}

/** /credentials 总览：企业资质 / 产品检测报告 / 质量体系认证证书 三个栏目入口 */
export function CredentialsPage() {
  const { company, credentials, page, language } = useCredentials();
  const groups = groupCredentials(credentials);
  return <PageFrame company={company} eyebrow="CREDENTIALS & IP" title={page.title} intro={page.intro}>
    <section className="content-page-section"><div className="credential-category-grid">
      {CREDENTIAL_CATEGORIES.map((category) => {
        const items = groups[category.slug];
        const cover = items.find((item) => item.image)?.image;
        const Icon = credentialCategoryIcons[category.slug];
        const count = language === "en" ? `${items.length} document${items.length === 1 ? "" : "s"}` : `共 ${items.length} 份资料`;
        return <Link className="credential-category-card" href={`/credentials/${category.slug}`} key={category.slug}>
          <div className="credential-category-media">{cover ? <img src={cover} alt={language === "en" ? `${category.eyebrow.toLowerCase()} cover` : `${category.title}代表图`} loading="lazy" /> : <span className="credential-category-placeholder"><Icon /></span>}</div>
          <div className="credential-category-copy">
            <small>{category.eyebrow}</small>
            <h2>{category.title}</h2>
            <p>{category.description}</p>
            <span className="credential-category-meta"><span>{count}</span><span className="content-card-action">查看栏目<ArrowUpRight size={15} /></span></span>
          </div>
        </Link>;
      })}
    </div></section>
  </PageFrame>;
}

/** /credentials/:slug 栏目页：该栏目全部证书，点开看大图（灯箱） */
export function CredentialCategoryPage() {
  const [, params] = useRoute("/credentials/:slug");
  const { company, credentials, language } = useCredentials();
  const [selected, setSelected] = useState<CredentialItem | null>(null);
  const category = credentialCategoryBySlug(params?.slug);
  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);
  if (!category) return <NotFound />;
  const items = groupCredentials(credentials)[category.slug];
  const Icon = credentialCategoryIcons[category.slug];
  return <PageFrame company={company} eyebrow={category.eyebrow} title={category.title} intro={category.description} backHref="/credentials" backLabel="返回资质与专利">
    <section className="content-page-section">
      {items.length ? <div className="credential-grid">
        {items.map((item, index) => <article className="credential-card" key={`${item.title}-${index}`}>
          {item.image
            ? <button type="button" className="credential-card-media" onClick={() => setSelected(item)} aria-label={language === "en" ? `View larger: ${item.title}` : `点击查看大图：${item.title}`}><img src={item.image} alt={language === "en" ? `${item.title} image` : `${item.title}图片`} loading="lazy" /></button>
            : <div className="credential-card-media credential-card-empty"><Icon /><span>暂无图片</span></div>}
          <div className="credential-card-copy">
            {item.type && <small>{item.type}</small>}
            <h2>{item.title}</h2>
            <p>{item.code || "资料信息待补充"}</p>
            {item.image && <button type="button" className="content-card-action credential-card-action" onClick={() => setSelected(item)}>点击查看大图<ArrowUpRight size={15} /></button>}
          </div>
        </article>)}
      </div> : <div className="credential-empty"><Icon /><b>该栏目暂无证书资料</b><span>证书资料陆续补充中，如需查阅请联系业务团队。</span></div>}
    </section>
    {selected?.image && <div className="credential-lightbox" role="dialog" aria-modal="true" aria-label={selected.title} onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
      <figure>
        <button type="button" className="credential-lightbox-close" aria-label="关闭大图" onClick={() => setSelected(null)}><X size={20} /></button>
        <img src={selected.image} alt={language === "en" ? `${selected.title} image` : `${selected.title}图片`} />
        <figcaption><b>{selected.title}</b>{selected.code && <span>{selected.code}</span>}</figcaption>
      </figure>
    </div>}
  </PageFrame>;
}

export function ListingRoute({ kind }: { kind: Exclude<Kind, "factory" | "about" | "contact"> }) { return <ListingPage kind={kind} />; }
