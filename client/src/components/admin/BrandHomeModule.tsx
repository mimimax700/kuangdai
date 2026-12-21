import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Image, ImagePlus, LayoutTemplate, Plus, Save, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { ImageField, VideoField } from "@/components/admin/ContentModule";
import { adminUploadMediaWithInfo } from "@/lib/api";
import { formatBytes } from "@/lib/imageCompress";
import type { SiteContent } from "@/data/siteContent";

type Brand = SiteContent["company"];
type HomeMedia = SiteContent["homepage"];

/** 一次选多张图片批量上传（自动压缩），用于轮播图/图库。 */
export function MultiImageUpload({ label, onUploaded, onUploadingChange }: {
  label: string;
  onUploaded: (urls: string[]) => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const choose = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = "";
    if (!files.length) return;
    setBusy(true);
    onUploadingChange(true);
    const urls: string[] = [];
    let original = 0;
    let final = 0;
    try {
      for (const file of files) {
        const result = await adminUploadMediaWithInfo(file);
        urls.push(result.url);
        original += result.originalSize;
        final += result.finalSize;
      }
      onUploaded(urls);
      toast.success(`已上传 ${urls.length} 张图片（${formatBytes(original)} → ${formatBytes(final)}）`);
    } catch (error) {
      if (urls.length) onUploaded(urls);
      toast.error(error instanceof Error ? error.message : "图片上传失败，请稍后重试");
    } finally {
      setBusy(false);
      onUploadingChange(false);
    }
  };
  return <label className="admin-secondary admin-file-button">
    <ImagePlus size={15} />{busy ? "正在批量上传…" : label}
    <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,.heic,.heif" onChange={(event) => void choose(event)} disabled={busy} />
  </label>;
}

export function BrandHomeModule({ company, homepage, onSave, saving, language = "zh" }: {
  company: Brand;
  homepage: HomeMedia;
  onSave: (company: Brand, homepage: HomeMedia) => Promise<void>;
  saving: boolean;
  language?: "zh" | "en";
}) {
  const [brandDraft, setBrandDraft] = useState(company);
  const [homeDraft, setHomeDraft] = useState(homepage);
  const [activeUploads, setActiveUploads] = useState(0);
  const updateUploadCount = (uploading: boolean) => setActiveUploads((count) => Math.max(0, count + (uploading ? 1 : -1)));
  const heroImages = homeDraft.heroImages?.length ? homeDraft.heroImages : homeDraft.heroImage ? [homeDraft.heroImage] : [];
  const updateHeroImages = (images: string[]) => setHomeDraft((current) => ({ ...current, heroImages: images, heroImage: images[0] ?? "" }));
  const dirty = JSON.stringify(brandDraft) !== JSON.stringify(company) || JSON.stringify(homeDraft) !== JSON.stringify(homepage);

  useEffect(() => {
    setBrandDraft(company);
    setHomeDraft(homepage);
  }, [company, homepage]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const moveHero = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= heroImages.length) return;
    const next = [...heroImages];
    [next[index], next[target]] = [next[target], next[index]];
    updateHeroImages(next);
  };
  const setHome = (patch: Partial<HomeMedia>) => setHomeDraft((current) => ({ ...current, ...patch }));

  const save = async () => {
    try {
      await onSave(brandDraft, homeDraft);
    } catch {
      toast.error("保存失败，请稍后重试");
    }
  };

  return <section className="brand-home-module">
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">BRAND & HOMEPAGE</p><h1>品牌与首页</h1><p>官网首页从上到下每个区块都在这里改：Logo、轮播图、主标题、核心产品、快速了解、联系条。保存后同步到{language === "en" ? "英文站" : "中文站"}。<a href="/" target="_blank" rel="noreferrer">预览前台首页 ↗</a></p></div>
      <button className="admin-primary" type="button" onClick={() => void save()} disabled={saving || activeUploads > 0 || !dirty}><Save size={16} />{saving ? "保存中…" : activeUploads ? "媒体上传中…" : dirty ? "保存设置" : "已保存"}</button>
    </div>
    <div className="admin-notice brand-home-notice"><b>公开素材提醒</b><p>Logo、首页图片和视频会公开显示在官网。请仅上传企业拥有权利或已获授权、适合公开的素材；图片可点击选择、拖拽或粘贴上传，大图自动压缩，视频最大 32 MiB。</p></div>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><Image size={18} /></span><div><h2>企业 Logo（中英文）</h2><p>显示在官网顶部导航和页面底部。中文版与英文版可分别上传；英文版不上传时使用内置英文 Logo。</p></div></header>
      <div className="admin-brand-media-grid">
        <div><label className="admin-brand-field-label">中文版 Logo</label>
          <ImageField label="中文版 Logo" value={brandDraft.logo ?? ""} fit="contain" onChange={(logo) => setBrandDraft((current) => ({ ...current, logo }))} onUploadingChange={updateUploadCount} /></div>
        <div><label className="admin-brand-field-label">英文版 Logo</label>
          <ImageField label="英文版 Logo" value={brandDraft.logoEn ?? ""} fit="contain" onChange={(logoEn) => setBrandDraft((current) => ({ ...current, logoEn }))} onUploadingChange={updateUploadCount} /></div>
      </div>
    </article>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><Video size={18} /></span><div><h2>首页轮播图与视频</h2><p>首页最上方全幅轮播，按顺序自动播放，可上移/下移调顺序；视频作为单独一页展示。没有自定义照片时使用默认产品照片。</p></div></header>
      <div className="admin-brand-media-grid">
        <div className="homepage-photos-field"><label className="admin-brand-field-label">首页轮播照片</label>
          {heroImages.map((image, index) => <div className="homepage-photo-item" key={`hero-image-${index}`}>
            <ImageField label={`首页轮播照片 ${index + 1}`} value={image} fit="contain" onChange={(value) => updateHeroImages(heroImages.map((current, currentIndex) => currentIndex === index ? value : current))} onUploadingChange={updateUploadCount} />
            <div className="admin-record-actions">
              <button className="admin-quiet-button" type="button" disabled={index === 0} onClick={() => moveHero(index, -1)}><ArrowUp size={14} />上移</button>
              <button className="admin-quiet-button" type="button" disabled={index === heroImages.length - 1} onClick={() => moveHero(index, 1)}><ArrowDown size={14} />下移</button>
              <button className="admin-danger-button" type="button" onClick={() => { if (window.confirm("确定移除这张轮播照片吗？")) updateHeroImages(heroImages.filter((_, currentIndex) => currentIndex !== index)); }}><Trash2 size={14} />移除</button>
            </div>
          </div>)}
          <div className="admin-record-actions">
            <button className="admin-secondary homepage-add-photo" type="button" onClick={() => updateHeroImages([...heroImages, ""])}><Plus size={15} /><ImagePlus size={15} />添加一张</button>
            <MultiImageUpload label="一次上传多张" onUploaded={(urls) => updateHeroImages([...heroImages.filter(Boolean), ...urls])} onUploadingChange={updateUploadCount} />
          </div>
        </div>
        <div><label className="admin-brand-field-label">首页主视觉视频（可选）</label><VideoField label="首页主视觉视频" value={homeDraft.heroVideo ?? ""} onChange={(heroVideo) => setHome({ heroVideo })} onUploadingChange={updateUploadCount} /></div>
      </div>
    </article>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><LayoutTemplate size={18} /></span><div><h2>首页主标题文案</h2><p>压在轮播图上的大标题和说明文字。</p></div></header>
      <div className="admin-fields">
        <label>主标题第一行<input value={homeDraft.heroTitleLine1 ?? ""} maxLength={40} onChange={(e) => setHome({ heroTitleLine1: e.target.value })} /></label>
        <label>主标题第二行<input value={homeDraft.heroTitleLine2 ?? ""} maxLength={40} onChange={(e) => setHome({ heroTitleLine2: e.target.value })} /></label>
        <label>主标题强调词（橙色）<input value={homeDraft.heroTitleAccent ?? ""} maxLength={40} onChange={(e) => setHome({ heroTitleAccent: e.target.value })} /></label>
        <label>底部小字<input value={homeDraft.heroFootnote ?? ""} maxLength={80} onChange={(e) => setHome({ heroFootnote: e.target.value })} /></label>
        <label className="wide-field">主标题下方说明（可换行）<textarea rows={2} maxLength={300} value={homeDraft.heroDescription ?? ""} onChange={(e) => setHome({ heroDescription: e.target.value })} /></label>
      </div>
    </article>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><LayoutTemplate size={18} /></span><div><h2>首页三项卖点</h2><p>轮播图下方横条里的三项卖点和右侧说明。</p></div></header>
      {(homeDraft.trustItems ?? []).map((item, index) => <div className="admin-fields" key={index}>
        <label>卖点 {index + 1} 标题<input value={item.title} maxLength={40} onChange={(e) => setHome({ trustItems: homeDraft.trustItems.map((c, i) => i === index ? { ...c, title: e.target.value } : c) })} /></label>
        <label>卖点 {index + 1} 说明<input value={item.detail} maxLength={80} onChange={(e) => setHome({ trustItems: homeDraft.trustItems.map((c, i) => i === index ? { ...c, detail: e.target.value } : c) })} /></label>
      </div>)}
      <div className="admin-fields"><label className="wide-field">右侧说明（可换行）<textarea rows={2} maxLength={120} value={homeDraft.trustNote ?? ""} onChange={(e) => setHome({ trustNote: e.target.value })} /></label></div>
    </article>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><LayoutTemplate size={18} /></span><div><h2>核心产品与快速了解</h2><p>「核心产品」显示产品列表的前几件（在「产品中心」模块用上移/下移决定哪几件）；「快速了解」是三张入口卡片。</p></div></header>
      <div className="admin-fields">
        <label>核心产品标题<input value={homeDraft.featuredTitle ?? ""} maxLength={40} onChange={(e) => setHome({ featuredTitle: e.target.value })} /></label>
        <label>核心产品显示数量（1-6）<input type="number" min={1} max={6} value={homeDraft.featuredCount ?? 2} onChange={(e) => setHome({ featuredCount: Math.max(1, Math.min(6, Number(e.target.value) || 2)) })} /></label>
        <label>快速了解标题<input value={homeDraft.shortcutsTitle ?? ""} maxLength={40} onChange={(e) => setHome({ shortcutsTitle: e.target.value })} /></label>
        <label>快速了解说明<input value={homeDraft.shortcutsIntro ?? ""} maxLength={120} onChange={(e) => setHome({ shortcutsIntro: e.target.value })} /></label>
      </div>
      {(homeDraft.shortcuts ?? []).map((item, index) => <div className="admin-fields" key={index}>
        <label>入口卡片 {index + 1} 标题<input value={item.title} maxLength={40} onChange={(e) => setHome({ shortcuts: homeDraft.shortcuts.map((c, i) => i === index ? { ...c, title: e.target.value } : c) })} /></label>
        <label>入口卡片 {index + 1} 说明<input value={item.detail} maxLength={80} onChange={(e) => setHome({ shortcuts: homeDraft.shortcuts.map((c, i) => i === index ? { ...c, detail: e.target.value } : c) })} /></label>
        <label>入口卡片 {index + 1} 跳转链接<input value={item.href} placeholder="/services" onChange={(e) => setHome({ shortcuts: homeDraft.shortcuts.map((c, i) => i === index ? { ...c, href: e.target.value } : c) })} /></label>
      </div>)}
    </article>

    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><LayoutTemplate size={18} /></span><div><h2>首页底部联系条</h2><p>首页最下方深色横条的大标题和说明；地址/电话/邮箱在「企业信息」里改。</p></div></header>
      <div className="admin-fields">
        <label className="wide-field">联系条大标题（可换行）<textarea rows={2} maxLength={80} value={homeDraft.contactTitle ?? ""} onChange={(e) => setHome({ contactTitle: e.target.value })} /></label>
        <label className="wide-field">联系条说明<input value={homeDraft.contactText ?? ""} maxLength={160} onChange={(e) => setHome({ contactText: e.target.value })} /></label>
      </div>
    </article>
  </section>;
}
