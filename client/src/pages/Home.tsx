import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { submitInquiry as submitInquiryRequest } from "@/lib/api";
import { useSiteContent } from "@/lib/useSiteContent";
import { productSlug } from "@/lib/contentRoutes";

import { TranslateTree, translateText, useLanguage } from "@/i18n";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

type HeroSlide = { type: "image"; src: string } | { type: "video"; src: string; poster?: string };

export function InquiryForm() {
  const { language } = useLanguage();
  const [form, setForm] = useState({ name: "", companyName: "", email: "", phone: "", message: "" });
  const submitInquiry = useMutation({ mutationFn: submitInquiryRequest, onSuccess: () => { setForm({ name: "", companyName: "", email: "", phone: "", message: "" }); toast.success(translateText("留言已提交，我们会尽快与您联系。", language)); }, onError: (error) => toast.error(translateText(error.message || "提交未成功，请稍后重试。", language)) });
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  return <TranslateTree><form className="inquiry-form" onSubmit={(event) => { event.preventDefault(); submitInquiry.mutate(form); }}>
    <div className="form-grid"><label><span>您的姓名 <i className="required-mark" aria-hidden="true">*</i></span><input required maxLength={80} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="怎么称呼您" /></label><label>公司 / 单位<input maxLength={180} value={form.companyName} onChange={(e) => set("companyName", e.target.value)} placeholder="单位名称" /></label><label><span>电子邮箱 <i className="required-mark" aria-hidden="true">*</i></span><input required type="email" maxLength={254} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="name@company.com" /></label><label>联系电话<input maxLength={40} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="便于业务联系" /></label></div>
    <label><span>需求简述 <i className="required-mark" aria-hidden="true">*</i></span><textarea required maxLength={3000} rows={4} value={form.message} onChange={(e) => set("message", e.target.value)} placeholder="请简要说明矿山工况、产品需求或希望沟通的事项" /></label>
    <div className="form-submit"><p>提交的信息仅用于回复本次咨询。请勿在留言中填写敏感或机密信息。</p><button className="button button-orange" type="submit" disabled={submitInquiry.isPending}>{submitInquiry.isPending ? "正在提交…" : "提交咨询"}<ArrowUpRight size={17} /></button></div>
  </form></TranslateTree>;
}

export default function Home() {
  const { site, fallback: defaultSiteContent, language } = useSiteContent();
  const company = site.company ?? defaultSiteContent.company;
  const homepage = site.homepage ?? defaultSiteContent.homepage;
  const products = site.products?.length ? site.products : defaultSiteContent.products;
  const featured = products.slice(0, Math.max(1, Math.min(6, homepage.featuredCount || 2)));
  const uploadedImages = Array.isArray(homepage.heroImages) ? homepage.heroImages.filter((url): url is string => typeof url === "string" && url.length > 0) : [];
  const productImages = products.slice(0, 3).map((product) => product.image).filter((url): url is string => typeof url === "string" && url.length > 0);
  const defaultImages = defaultSiteContent.products.slice(0, 3).map((product) => product.image).filter(Boolean);
  const heroImages = uploadedImages.length ? uploadedImages : homepage.heroImage ? [homepage.heroImage] : productImages.length ? productImages : defaultImages;
  const slides: HeroSlide[] = [
    ...heroImages.map((src): HeroSlide => ({ type: "image", src })),
    ...(homepage.heroVideo ? [{ type: "video" as const, src: homepage.heroVideo, poster: heroImages[0] }] : []),
  ];
  const [activeSlide, setActiveSlide] = useState(0);
  const slideCount = slides.length;
  useEffect(() => setActiveSlide((current) => current % slideCount), [slideCount]);
  useEffect(() => {
    if (slideCount < 2 || slides[activeSlide]?.type === "video") return;
    const interval = window.setInterval(() => setActiveSlide((current) => (current + 1) % slideCount), 5000);
    return () => window.clearInterval(interval);
  }, [activeSlide, slideCount]);
  const shortcuts = (homepage.shortcuts?.length ? homepage.shortcuts : defaultSiteContent.homepage.shortcuts).map((item, index) => ({ ...item, number: String(index + 1).padStart(2, "0") }));
  const trustItems = homepage.trustItems?.length ? homepage.trustItems : defaultSiteContent.homepage.trustItems;
  const lines = (text: string) => (text || "").split("\n").map((line, index, all) => <span key={index}>{line}{index < all.length - 1 && <br />}</span>);
  return <TranslateTree><div id="top" className="site-shell"><SiteHeader company={company} />
    <main>
      <section className="hero-section"><div className="hero-slides" aria-live="off">{slides.map((slide, index) => slide.type === "image"
        ? <img key={`hero-image-${index}-${slide.src}`} className={index === activeSlide ? "hero-slide-image active" : "hero-slide-image"} src={slide.src} alt={language === "en" ? `${company.name} homepage photo ${index + 1}` : `${company.name}首页展示照片 ${index + 1}`} loading={index === 0 ? "eager" : "lazy"} aria-hidden={index !== activeSlide} />
        : <video key={`hero-video-${index}`} className={index === activeSlide ? "hero-slide-video active" : "hero-slide-video"} src={slide.src} poster={slide.poster} controls preload="metadata" playsInline aria-label={language === "en" ? `${company.name} homepage video` : `${company.name}首页视频`} aria-hidden={index !== activeSlide} />)}</div><div className="hero-content"><div className="hero-overline"><span className="status-pip" /> MINING CONVEYOR SYSTEMS <span className="hero-line" /></div><h1>{homepage.heroTitleLine1}<br /><span>{homepage.heroTitleLine2}</span><em>{homepage.heroTitleAccent}</em></h1><p className="hero-description">{lines(homepage.heroDescription)}</p><div className="hero-cta"><Link className="button button-orange" href="/products">探索核心产品 <ArrowRight size={17} /></Link><Link className="button button-ghost" href="/about">了解我们 <ArrowUpRight size={16} /></Link></div><div className="hero-footnote"><span>{homepage.heroFootnote}</span><span>MINING CONVEYOR SYSTEMS</span></div></div><div className="hero-side-label">ENGINEERED FOR THE DEMANDS BELOW</div>{slideCount > 1 && <div className="hero-carousel-controls" role="group" aria-label="首页照片轮播控制"><button type="button" aria-label="上一张" onClick={() => setActiveSlide((current) => (current - 1 + slideCount) % slideCount)}><ArrowLeft size={16} /></button><div>{slides.map((slide, index) => <button key={`hero-dot-${slide.type}-${index}`} type="button" className={index === activeSlide ? "hero-dot active" : "hero-dot"} aria-label={language === "en" ? `Go to ${slide.type === "video" ? "video" : "photo"} ${index + 1}` : `切换到第 ${index + 1} 张${slide.type === "video" ? "视频" : "照片"}`} aria-current={index === activeSlide ? "true" : undefined} onClick={() => setActiveSlide(index)} />)}</div><button type="button" aria-label="下一张" onClick={() => setActiveSlide((current) => (current + 1) % slideCount)}><ArrowRight size={16} /></button></div>}</section>
      <section className="trust-strip">{trustItems.map((item, index) => <div key={index}><span className="trust-index">{String(index + 1).padStart(2, "0")}</span><span><b>{item.title}</b><small>{item.detail}</small></span></div>)}<div className="trust-note">{lines(homepage.trustNote)}</div></section>
      <section className="home-product-section"><div className="home-section-title"><div><p className="eyebrow"><span>PRODUCTS</span> FEATURED</p><h2>{homepage.featuredTitle}</h2></div><Link className="text-link" href="/products">查看全部产品 <ArrowUpRight size={16} /></Link></div><div className="home-product-grid">{featured.map((product, index) => <Link className="home-product-card" href={`/products/${productSlug(product, index)}`} key={product.name}><div className="home-product-image"><img src={product.image} alt={product.name} loading="lazy" /><span>PRODUCT / 0{index + 1}</span></div><div><small>{product.tag}</small><h3>{product.name}</h3><p>{product.spec}</p><ArrowUpRight /></div></Link>)}</div></section>
      <section className="home-shortcuts"><div className="home-section-title"><div><p className="eyebrow"><span>EXPLORE</span> COMPANY</p><h2>{homepage.shortcutsTitle}</h2></div><p>{homepage.shortcutsIntro}</p></div><div className="home-shortcut-grid">{shortcuts.map((item) => <Link href={item.href} key={item.number}><span>{item.number}</span><div><h3>{item.title}</h3><p>{item.detail}</p></div><ArrowUpRight /></Link>)}</div></section>
      <section className="home-contact-strip"><div><p className="eyebrow"><span>CONTACT</span> BUSINESS</p><h2>{lines(homepage.contactTitle)}</h2><p>{homepage.contactText}</p></div><Link className="button button-orange" href="/contact">联系业务团队 <ArrowRight size={17} /></Link><div className="home-contact-meta"><span><MapPin />{company.location}</span><span><Phone />{company.phone}</span><span><Mail />{company.email}</span></div></section>
    </main><SiteFooter company={company} /></div></TranslateTree>;
}
