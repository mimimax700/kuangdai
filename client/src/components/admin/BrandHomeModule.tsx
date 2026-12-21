import { useEffect, useState } from "react";
import { Image, ImagePlus, Plus, Save, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { ImageField, VideoField } from "@/components/admin/ContentModule";
import type { SiteContent } from "@/data/siteContent";

type Brand = SiteContent["company"];
type HomeMedia = SiteContent["homepage"];

export function BrandHomeModule({ company, homepage, onSave, saving }: {
  company: Brand;
  homepage: HomeMedia;
  onSave: (company: Brand, homepage: HomeMedia) => Promise<void>;
  saving: boolean;
}) {
  const [brandDraft, setBrandDraft] = useState(company);
  const [homeDraft, setHomeDraft] = useState(homepage);
  const [activeUploads, setActiveUploads] = useState(0);
  const updateUploadCount = (uploading: boolean) => setActiveUploads((count) => Math.max(0, count + (uploading ? 1 : -1)));
  const heroImages = homeDraft.heroImages?.length ? homeDraft.heroImages : homeDraft.heroImage ? [homeDraft.heroImage] : [];
  const updateHeroImages = (images: string[]) => setHomeDraft((current) => ({ ...current, heroImages: images, heroImage: images[0] ?? "" }));

  useEffect(() => {
    setBrandDraft(company);
    setHomeDraft(homepage);
  }, [company, homepage]);

  const save = async () => {
    try {
      await onSave(brandDraft, homeDraft);
    } catch {
      toast.error("保存失败，请稍后重试");
    }
  };

  return <section className="brand-home-module">
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">BRAND & HOMEPAGE</p><h1>品牌与首页</h1><p>上传企业 Logo 与首页主视觉图片/视频；保存后官网内容立即更新。</p></div>
      <button className="admin-primary" type="button" onClick={() => void save()} disabled={saving || activeUploads > 0}><Save size={16} />{saving ? "保存中…" : activeUploads ? "媒体上传中…" : "保存设置"}</button>
    </div>
    <div className="admin-notice brand-home-notice"><b>公开素材提醒</b><p>Logo、首页图片和视频会公开显示在官网。请仅上传企业拥有权利或已获授权、适合公开的素材；图片支持 JPG、PNG、WebP、HEIC、GIF，大图会自动压缩后上传，视频支持 MP4、MOV、WebM（最大 32 MiB）。</p></div>
    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><Image size={18} /></span><div><h2>企业 Logo</h2><p>显示在官网顶部导航和页面底部。移除后会恢复原有文字标志。</p></div></header>
      <ImageField label="企业 Logo" value={brandDraft.logo ?? ""} fit="contain" onChange={(logo) => setBrandDraft((current) => ({ ...current, logo }))} onUploadingChange={updateUploadCount} />
    </article>
    <article className="admin-brand-card">
      <header><span className="admin-brand-icon"><Video size={18} /></span><div><h2>首页主视觉</h2><p>可添加多张图片组成全幅轮播，并按顺序自动播放；首页视频会作为单独一页展示，观看时暂停自动切换。没有自定义照片时使用默认产品照片。</p></div></header>
      <div className="admin-brand-media-grid">
        <div className="homepage-photos-field"><label className="admin-brand-field-label">首页轮播照片</label>{heroImages.map((image, index) => <div className="homepage-photo-item" key={`hero-image-${index}`}><ImageField label={`首页轮播照片 ${index + 1}`} value={image} fit="contain" onChange={(value) => updateHeroImages(heroImages.map((current, currentIndex) => currentIndex === index ? value : current))} onUploadingChange={updateUploadCount} /><button className="admin-danger-button" type="button" onClick={() => updateHeroImages(heroImages.filter((_, currentIndex) => currentIndex !== index))}><Trash2 size={14} />移除此照片</button></div>)}<button className="admin-secondary homepage-add-photo" type="button" onClick={() => updateHeroImages([...heroImages, ""])}><Plus size={15} /><ImagePlus size={15} />添加轮播照片</button></div>
        <div><label className="admin-brand-field-label">首页主视觉视频（可选）</label><VideoField label="首页主视觉视频" value={homeDraft.heroVideo ?? ""} onChange={(heroVideo) => setHomeDraft((current) => ({ ...current, heroVideo }))} onUploadingChange={updateUploadCount} /></div>
      </div>
    </article>
  </section>;
}
