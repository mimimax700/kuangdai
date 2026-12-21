import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Factory, ImagePlus, Plus, Save, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { ImageField, VideoField } from "@/components/admin/ContentModule";
import { MultiImageUpload } from "@/components/admin/BrandHomeModule";
import type { FactoryPageContent } from "@/data/siteContent";

export function FactoryPageModule({ factory, onSave, saving, language = "zh" }: {
  factory: FactoryPageContent;
  onSave: (factory: FactoryPageContent) => Promise<void>;
  saving: boolean;
  language?: "zh" | "en";
}) {
  const [draft, setDraft] = useState(factory);
  const [activeUploads, setActiveUploads] = useState(0);
  const updateUploadCount = (uploading: boolean) => setActiveUploads((count) => Math.max(0, count + (uploading ? 1 : -1)));
  const galleryImages = Array.isArray(draft.galleryImages) ? draft.galleryImages : [];

  useEffect(() => setDraft(factory), [factory]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(factory);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const moveGallery = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= galleryImages.length) return;
    const next = [...galleryImages];
    [next[index], next[target]] = [next[target], next[index]];
    updateGallery(next);
  };

  const updateGallery = (images: string[]) => setDraft((current) => ({ ...current, galleryImages: images }));
  const save = async () => {
    try {
      await onSave(draft);
    } catch {
      toast.error("保存失败，请稍后重试");
    }
  };

  return <section className="factory-admin-module">
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">FACTORY & MANUFACTURING</p><h1>生产现场与制造</h1><p>编辑官网「厂区与制造」页面的标题、介绍、主图、视频和照片集，保存后同步到{language === "en" ? "英文站" : "中文站"}。<a href="/factory" target="_blank" rel="noreferrer">预览前台页面 ↗</a></p></div>
      <button className="admin-primary" type="button" onClick={() => void save()} disabled={saving || activeUploads > 0 || !dirty}><Save size={16} />{saving ? "保存中…" : activeUploads ? "媒体上传中…" : dirty ? "保存页面设置" : "已保存"}</button>
    </div>
    <div className="admin-notice"><b>公开素材提醒</b><p>本页面保存的图片、视频与文案会公开显示在官网。请仅使用已获企业授权、适合对外公开的现场素材；不要填写未经核实的产能、认证或客户信息。</p></div>
    <article className="factory-admin-card">
      <header><span className="admin-brand-icon"><Factory size={18} /></span><div><h2>页面文案</h2><p>编辑页面标题、摘要和制造现场介绍。</p></div></header>
      <div className="admin-fields">
        <label>页面标题<input value={draft.title} maxLength={120} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} /></label>
        <label>内容区标题<input value={draft.heading} maxLength={120} onChange={(event) => setDraft((current) => ({ ...current, heading: event.target.value }))} /></label>
        <label className="wide-field">页面摘要<textarea rows={3} maxLength={1000} value={draft.intro} onChange={(event) => setDraft((current) => ({ ...current, intro: event.target.value }))} /></label>
        <label className="wide-field">现场介绍<textarea rows={6} maxLength={5000} value={draft.description} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} /></label>
      </div>
    </article>
    <article className="factory-admin-card">
      <header><span className="admin-brand-icon"><ImagePlus size={18} /></span><div><h2>现场照片与视频</h2><p>主图显示在介绍旁，多张现场照片显示在下方；可选视频提供原生播放器。</p></div></header>
      <div className="factory-admin-media-grid">
        <div><label className="admin-brand-field-label">现场主图</label><ImageField label="生产现场主图" value={draft.image ?? ""} fit="contain" onChange={(image) => setDraft((current) => ({ ...current, image }))} onUploadingChange={updateUploadCount} /></div>
        <div><label className="admin-brand-field-label">现场视频（可选）</label><VideoField label="生产现场视频" value={draft.video ?? ""} onChange={(video) => setDraft((current) => ({ ...current, video }))} onUploadingChange={updateUploadCount} /></div>
      </div>
      <div className="factory-gallery-editor">
        <div className="factory-gallery-heading"><div><b>现场照片集</b><small>上传多张照片组成现场展示图库。</small></div><span className="admin-record-actions"><button className="admin-secondary" type="button" onClick={() => updateGallery([...galleryImages, ""])}><Plus size={15} />添加一张</button><MultiImageUpload label="一次上传多张" onUploaded={(urls) => updateGallery([...galleryImages.filter(Boolean), ...urls])} onUploadingChange={updateUploadCount} /></span></div>
        {galleryImages.length > 0 && <div className="factory-gallery-editor-grid">{galleryImages.map((image, index) => <div className="factory-gallery-editor-item" key={`factory-gallery-${index}`}><ImageField label={`现场照片 ${index + 1}`} value={image} fit="contain" onChange={(value) => updateGallery(galleryImages.map((current, currentIndex) => currentIndex === index ? value : current))} onUploadingChange={updateUploadCount} /><span className="admin-record-actions"><button className="admin-quiet-button" type="button" disabled={index === 0} onClick={() => moveGallery(index, -1)}><ArrowUp size={14} />上移</button><button className="admin-quiet-button" type="button" disabled={index === galleryImages.length - 1} onClick={() => moveGallery(index, 1)}><ArrowDown size={14} />下移</button><button className="admin-danger-button" type="button" onClick={() => { if (window.confirm("确定移除这张照片吗？")) updateGallery(galleryImages.filter((_, currentIndex) => currentIndex !== index)); }}><Trash2 size={14} />移除</button></span></div>)}</div>}
      </div>
    </article>
  </section>;
}
