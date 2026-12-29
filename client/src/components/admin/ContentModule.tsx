import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Globe2, ImagePlus, LoaderCircle, Pencil, Pin, Plus, Search, Trash2, Video, X } from "lucide-react";
import { toast } from "sonner";
import { adminUploadMedia, adminUploadMediaWithInfo, type UploadStatus } from "@/lib/api";
import { formatBytes } from "@/lib/imageCompress";
import { productSlug } from "@/lib/contentRoutes";
import { RichTextEditor } from "./RichTextEditor";
import { htmlToPlainText } from "@/lib/richText";
import { CREDENTIAL_CATEGORIES, credentialCategory } from "@/lib/credentials";

export type ContentItem = Record<string, string>;
export type ContentKey = "products" | "cases" | "news" | "credentials" | "services";
type Field = { key: string; label: string; type?: "text" | "textarea" | "richtext" | "image" | "video" | "select" | "date"; placeholder?: string; required?: boolean; hint?: string; group?: string; groupHint?: string; options?: { value: string; label: string }[] };

const fieldSets: Record<ContentKey, Field[]> = {
  news: [
    { key: "title", label: "文章标题", placeholder: "请输入文章标题", required: true },
    { key: "category", label: "文章分类", placeholder: "例如：行业动态", required: true },
    { key: "date", label: "发布日期", type: "date", required: true, hint: "显示在资讯卡片和文章页；列表顺序由排序决定，第一篇为大卡片" },
    { key: "excerpt", label: "文章摘要", type: "textarea", placeholder: "简要介绍文章内容，显示在资讯列表中", required: true },
    { key: "body", label: "文章正文", type: "richtext", placeholder: "在这里输入正文，可插入标题、列表、链接和图片…", required: true },
    { key: "image", label: "文章封面图", type: "image", placeholder: "选择本地图片上传" },
    { key: "video", label: "文章视频（可选）", type: "video", placeholder: "选择视频上传" },
    { key: "seoTitle", label: "SEO 标题", placeholder: "留空则使用文章标题", group: "搜索引擎优化（SEO）", groupHint: "下面三项决定这篇文章在百度、Google 等搜索引擎结果里显示的标题和简介，不填也能正常发布，系统会自动用文章标题和摘要。", hint: "建议 30 字以内，包含核心关键词" },
    { key: "seoDescription", label: "SEO 描述", type: "textarea", placeholder: "留空则使用文章摘要", hint: "建议 80-160 字，概括文章内容并包含关键词" },
    { key: "seoKeywords", label: "SEO 关键词", placeholder: "例如：矿用输送带，阻燃输送带，钢丝绳芯输送带", hint: "用逗号分隔，建议填 3-6 个与文章相关的词" },
  ],
  products: [
    { key: "name", label: "产品名称", placeholder: "请输入产品名称", required: true },
    { key: "english", label: "英文名称", placeholder: "可选", hint: "显示在产品详情页标题下方的小字" },
    { key: "spec", label: "产品特点", placeholder: "一句话说明产品特点", hint: "显示在产品卡片和详情页副标题" },
    { key: "tag", label: "产品标签", placeholder: "例如：矿山输送", hint: "显示在产品卡片左上角小标签" },
    { key: "description", label: "产品介绍", type: "textarea", placeholder: "介绍产品用途、工况与主要特点", required: true },
    { key: "image", label: "产品图片", type: "image", placeholder: "选择本地图片上传" },
    { key: "video", label: "产品视频（可选）", type: "video", placeholder: "选择视频上传" },
    { key: "seoTitle", label: "SEO 标题", placeholder: "留空则使用产品名称", group: "搜索引擎优化（SEO）", groupHint: "下面三项决定这个产品在百度、Google 等搜索引擎结果里显示的标题和简介，不填也能正常发布。", hint: "包含核心关键词，如：钢丝绳芯输送带厂家" },
    { key: "seoDescription", label: "SEO 描述", type: "textarea", placeholder: "留空则使用产品特点", hint: "建议 80-160 字，概括产品用途并包含关键词" },
    { key: "seoKeywords", label: "SEO 关键词", placeholder: "例如：钢丝绳芯输送带,长距离输送带", hint: "用逗号分隔，建议填 3-6 个与产品相关的词" },
  ],
  cases: [
    { key: "title", label: "案例标题", placeholder: "请输入项目或案例名称", required: true },
    { key: "customer", label: "客户名称", placeholder: "未获授权时请勿填写具体名称" },
    { key: "location", label: "项目地点", placeholder: "例如：山西省" },
    { key: "description", label: "案例介绍", type: "textarea", placeholder: "填写经客户授权可公开的项目介绍", required: true },
    { key: "image", label: "案例图片", type: "image", placeholder: "选择本地图片上传" },
    { key: "video", label: "案例视频（可选）", type: "video", placeholder: "选择视频上传" },
  ],
  credentials: [
    { key: "category", label: "所属栏目", type: "select", required: true, options: CREDENTIAL_CATEGORIES.map((category) => ({ value: category.slug, label: category.title })) },
    { key: "title", label: "证书 / 专利名称", placeholder: "请输入名称", required: true },
    { key: "type", label: "资料类型", placeholder: "例如：质量体系证书", required: true },
    { key: "code", label: "编号或补充说明", placeholder: "可选" },
    { key: "image", label: "证书 / 专利图片", type: "image", placeholder: "上传已获授权、可公开的图片" },
  ],
  services: [
    { key: "title", label: "服务名称", placeholder: "请输入服务名称", required: true },
    { key: "number", label: "排序编号", placeholder: "例如：01", hint: "用列表的上移/下移排序时会自动重新编号" },
    { key: "text", label: "服务介绍", type: "textarea", placeholder: "简要介绍服务内容", required: true },
  ],
};

const headings: Record<ContentKey, string> = { news: "行业资讯", products: "产品", cases: "客户案例", credentials: "资质与专利", services: "服务" };
const titleKey: Record<ContentKey, string> = { news: "title", products: "name", cases: "title", credentials: "title", services: "title" };
const beginnerTips: Record<ContentKey, string> = {
  news: "操作方法：点“新增行业资讯”，填写文章内容，按需上传封面图片或视频并预览，最后点“保存并发布”。发布后访客可立即查看。",
  products: "操作方法：点“新增产品”，填写名称和介绍；按需上传产品图片或视频并预览，最后保存。",
  cases: "操作方法：点“新增客户案例”，填写可公开的项目资料并按需上传案例图片或视频。请先确认客户名称及素材已获公开授权。",
  credentials: "操作方法：点“新增资质与专利”，先选所属栏目（企业资质 / 产品检测报告 / 质量体系认证证书），再填写名称、类别和编号，上传证书图片预览。证书会显示在官网对应栏目页。请勿上传包含隐私或不可公开信息的文件。",
  services: "操作方法：点“新增服务”，填写服务名称和介绍，再保存即可在网站同步更新。",
};

export function ImageField({ value, onChange, label, onUploadingChange, fit = "cover" }: { value: string; onChange: (value: string) => void; label: string; onUploadingChange: (uploading: boolean) => void; fit?: "cover" | "contain" }) {
  const [preview, setPreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("uploading");

  const [dragOver, setDragOver] = useState(false);
  const uploadFile = async (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setIsUploading(true);
    onUploadingChange(true);
    try {
      const result = await adminUploadMediaWithInfo(file, setUploadStatus);
      onChange(result.url);
      setPreview("");
      toast.success(result.compressed
        ? `图片已自动压缩并上传（${formatBytes(result.originalSize)} → ${formatBytes(result.finalSize)}）`
        : "图片已上传");
    } catch (error) {
      setPreview("");
      toast.error(error instanceof Error ? error.message : "图片上传失败，请稍后重试");
    } finally {
      URL.revokeObjectURL(objectUrl);
      setIsUploading(false);
      onUploadingChange(false);
    }
  };
  const chooseImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void uploadFile(file);
  };
  const onDrop = (event: React.DragEvent) => {
    event.preventDefault(); setDragOver(false);
    const file = [...event.dataTransfer.files].find((item) => item.type.startsWith("image/") || /\.(heic|heif)$/i.test(item.name));
    if (file) void uploadFile(file); else toast.error("请拖入图片文件");
  };
  const onPaste = (event: React.ClipboardEvent) => {
    const file = [...event.clipboardData.files].find((item) => item.type.startsWith("image/"));
    if (file) { event.preventDefault(); void uploadFile(file); }
  };

  const shownImage = preview || value;
  return <div className={`admin-image-field${dragOver ? " drag-over" : ""}`} tabIndex={0} title="点击选择，或把图片拖到这里，也可以复制图片后点这里粘贴" onDragOver={(event) => { event.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={onDrop} onPaste={onPaste}>
    <div className={`admin-image-preview${fit === "contain" ? " contain-image" : ""}`}>{shownImage ? <img src={shownImage} alt={`${label}预览`} /> : <div className="admin-image-empty"><ImagePlus size={24} /><span>尚未选择图片</span></div>}{isUploading && <div className="admin-image-uploading"><LoaderCircle className="spin" />{uploadStatus === "compressing" ? "正在压缩…" : "正在上传…"}</div>}</div>
    <div className="admin-image-controls"><label className="admin-secondary admin-file-button"><ImagePlus size={15} />{value ? "更换图片" : "选择图片"}<input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,.heic,.heif" onChange={(event) => void chooseImage(event)} disabled={isUploading} /></label>{value && <button className="admin-quiet-button" type="button" onClick={() => { onChange(""); setPreview(""); }}>移除图片</button>}<small>点「选择图片」，或把图片拖到预览框、复制后粘贴进来。支持 JPG、PNG、WebP、HEIC、GIF，大图自动压缩。上传后公开显示在网站上。</small></div>
  </div>;
}

export function VideoField({ value, onChange, label, onUploadingChange }: { value: string; onChange: (value: string) => void; label: string; onUploadingChange: (uploading: boolean) => void }) {
  const [preview, setPreview] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const [dragOver, setDragOver] = useState(false);
  const uploadFile = async (file: File) => {
    if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
      toast.error("请上传 MP4、MOV 或 WebM 视频");
      return;
    }
    if (file.size > 32 * 1024 * 1024) {
      toast.error("单个视频不能超过 32 MiB");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setIsUploading(true);
    onUploadingChange(true);
    try {
      const url = await adminUploadMedia(file);
      onChange(url);
      setPreview("");
      toast.success("视频已上传");
    } catch (error) {
      setPreview("");
      toast.error(error instanceof Error ? error.message : "视频上传失败，请稍后重试");
    } finally {
      URL.revokeObjectURL(objectUrl);
      setIsUploading(false);
      onUploadingChange(false);
    }
  };
  const chooseVideo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (file) void uploadFile(file);
  };
  const onDrop = (event: React.DragEvent) => {
    event.preventDefault(); setDragOver(false);
    const file = [...event.dataTransfer.files].find((item) => item.type.startsWith("video/"));
    if (file) void uploadFile(file); else toast.error("请拖入视频文件");
  };

  const shownVideo = preview || value;
  return <div className={`admin-video-field${dragOver ? " drag-over" : ""}`} title="点击选择，或把视频拖到这里" onDragOver={(event) => { event.preventDefault(); setDragOver(true); }} onDragLeave={() => setDragOver(false)} onDrop={onDrop}>
    <div className="admin-video-preview">{shownVideo ? <video src={shownVideo} controls preload="metadata" playsInline aria-label={`${label}预览`} /> : <div className="admin-image-empty"><Video size={24} /><span>尚未选择视频</span></div>}{isUploading && <div className="admin-image-uploading"><LoaderCircle className="spin" />正在上传</div>}</div>
    <div className="admin-image-controls"><label className="admin-secondary admin-file-button"><Video size={15} />{value ? "更换视频" : "选择视频"}<input type="file" accept="video/mp4,video/quicktime,video/webm" onChange={(event) => void chooseVideo(event)} disabled={isUploading} /></label>{value && <button className="admin-quiet-button" type="button" onClick={() => { onChange(""); setPreview(""); }}>移除视频</button>}<small>点「选择视频」或把视频拖到预览框。支持 MP4、MOV、WebM，最大 32 MiB。上传后公开显示在网站上。</small></div>
  </div>;
}

function RecordForm({ module, initial, onClose, onSave, saving }: { module: ContentKey; initial: ContentItem; onClose: () => void; onSave: (value: ContentItem) => Promise<void>; saving: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeUploads, setActiveUploads] = useState(0);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const requestClose = () => {
    if (activeUploads > 0) return;
    if (dirty && !window.confirm("有未保存的修改，确定放弃并关闭吗？")) return;
    onClose();
  };
  const updateUploadCount = (uploading: boolean) => setActiveUploads((count) => Math.max(0, count + (uploading ? 1 : -1)));
  const fields = fieldSets[module];
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    for (const field of fields) {
      const value = field.type === "richtext" ? htmlToPlainText(draft[field.key] ?? "") : (draft[field.key] ?? "").trim();
      if (field.required && !value) nextErrors[field.key] = `请填写${field.label}`;
      if (field.type === "date" && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) nextErrors[field.key] = "日期格式应为年-月-日，如 2026-12-21";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { toast.error("还有必填项没填好，请看红色提示"); return; }
    try { await onSave(draft); } catch { /* The parent mutation presents its own error message. */ }
  };
  return <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
    <form className="admin-record-modal" onSubmit={(event) => void submit(event)} role="dialog" aria-modal="true" aria-labelledby="record-editor-title">
      <header><div><span className="admin-eyebrow">内容管理 / {headings[module]}</span><h2 id="record-editor-title">{initial.__new ? `新增${headings[module]}` : `编辑${headings[module]}`}</h2></div><button className="admin-icon-button" type="button" aria-label="关闭编辑窗口" onClick={requestClose} disabled={activeUploads > 0}><X size={19} /></button></header>
      {module === "news" && <div className="admin-slug-note">文章链接由系统自动生成：<b>/news/{draft.slug}</b></div>}
      <div className="admin-record-fields">{fields.map((field, fieldIndex) => <>{field.group && fields[fieldIndex - 1]?.group !== field.group && <div className="admin-field-group" key={`group-${field.group}`}><b>{field.group}</b>{field.groupHint && <p>{field.groupHint}</p>}</div>}<div className={`admin-field-wrap ${field.type === "image" || field.type === "video" || field.type === "richtext" || field.key.startsWith("seo") ? "wide-field" : ""}`} key={field.key}>
        {field.type !== "image" && field.type !== "video" && <label htmlFor={`edit-${field.key}`}>{field.label}{field.required && <i className="admin-required-star">* 必填</i>}</label>}
        {field.type === "image" ? <><label>{field.label}</label><ImageField label={field.label} value={draft[field.key] ?? ""} onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))} onUploadingChange={updateUploadCount} /></> : field.type === "video" ? <><label>{field.label}</label><VideoField label={field.label} value={draft[field.key] ?? ""} onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))} onUploadingChange={updateUploadCount} /></> : field.type === "richtext" ? <RichTextEditor value={draft[field.key] ?? ""} placeholder={field.placeholder} onUploadingChange={updateUploadCount} onChange={(html) => setDraft((current) => ({ ...current, [field.key]: html }))} /> : field.type === "select" ? <select id={`edit-${field.key}`} value={draft[field.key] ?? ""} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}>{(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === "textarea" ? <textarea id={`edit-${field.key}`} rows={field.key === "body" ? 10 : 4} value={draft[field.key] ?? ""} placeholder={field.placeholder} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} /> : <input id={`edit-${field.key}`} type={field.type === "date" ? "date" : "text"} value={draft[field.key] ?? ""} placeholder={field.placeholder} onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))} />}
        {field.hint && <small className="admin-field-hint">{field.hint}</small>}
        {field.key === "seoDescription" && <small className="admin-field-hint">当前 {(draft.seoDescription ?? "").trim().length} 字{(draft.seoDescription ?? "").trim() ? "" : "（留空将使用文章摘要）"}</small>}
        {errors[field.key] && <small className="admin-field-error">{errors[field.key]}</small>}
      </div></>)}</div>
      {module === "news" && <p className="admin-publish-note">保存后文章会立即显示在官网资讯栏目。正文支持标题、加粗、列表、引用、链接和图片；保存中文文章后会自动翻译同步到英文版（可在资讯列表上方关闭）。</p>}
      <footer><button className="admin-secondary" type="button" onClick={requestClose} disabled={activeUploads > 0}>取消</button><button className="admin-primary" type="submit" disabled={saving || activeUploads > 0}>{saving ? "正在保存…" : activeUploads > 0 ? "媒体上传中…" : "保存并发布"}</button></footer>
    </form>
  </div>;
}

export type NewsSyncControls = {
  autoTranslate: boolean;
  onToggleAutoTranslate: (enabled: boolean) => void;
  onSyncArticle: (article: ContentItem, index: number) => Promise<void>;
  syncingSlug: string | null;
};

export function ContentModule({ module, records, onSave, saving, language = "zh", featuredCount = 2, newsSync }: { module: ContentKey; records: ContentItem[]; onSave: (records: ContentItem[]) => Promise<void>; saving: boolean; language?: "zh" | "en"; featuredCount?: number; newsSync?: NewsSyncControls }) {
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ value: ContentItem; index: number | null } | null>(null);
  const filteredRecords = useMemo(() => records.map((item, index) => ({ item, index })).filter(({ item }) => Object.values(item).some((value) => String(value ?? "").toLowerCase().includes(search.toLowerCase()))), [records, search]);
  const fields = fieldSets[module];

  const startNew = () => {
    const value: ContentItem = Object.fromEntries(fields.map((field) => [field.key, ""]));
    if (module === "news") { value.slug = `article-${Date.now()}`; value.category = "行业动态"; value.date = new Date().toISOString().slice(0, 10); }
    if (module === "products") value.slug = `product-${Date.now()}`;
    if (module === "services") value.number = String(records.length + 1).padStart(2, "0");
    if (module === "credentials") value.category = "company";
    setForm({ value: { ...value, __new: "true" }, index: null });
  };
  const saveRecord = async (value: ContentItem) => {
    const cleanValue = { ...value }; delete cleanValue.__new;
    if (module === "news") {
      const duplicate = records.some((record, index) => record.slug === cleanValue.slug && index !== form?.index);
      if (duplicate) { toast.error("文章链接重复，请关闭窗口后重新新增"); return; }
    }
    const next = [...records];
    if (form?.index === null) next.unshift(cleanValue); else if (form?.index !== undefined) next[form.index] = cleanValue;
    await onSave(next);
    setForm(null);
    if ((module === "news" || module === "products") && language === "zh" && newsSync?.autoTranslate) {
      const savedIndex = form?.index === null ? 0 : form?.index ?? 0;
      void newsSync.onSyncArticle(cleanValue, savedIndex);
    }
  };
  const removeRecord = async (index: number) => {
    const name = records[index]?.[titleKey[module]] || "这条内容";
    if (!window.confirm(`确定删除“${name}”吗？删除后会从官网列表移除。已上传的图片、视频文件不会自动删除。`)) return;
    await onSave(records.filter((_, current) => current !== index));
  };

  const renumber = (list: ContentItem[]) => module === "services" ? list.map((item, index) => ({ ...item, number: String(index + 1).padStart(2, "0") })) : list;
  const moveRecord = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= records.length) return;
    const next = [...records];
    [next[index], next[target]] = [next[target], next[index]];
    await onSave(renumber(next));
  };
  const pinRecord = async (index: number) => {
    if (index === 0) return;
    const next = [...records];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    await onSave(renumber(next));
    toast.success(module === "news" ? "已置顶，这篇将作为资讯页大卡片展示" : "已移到最前");
  };

  return <section className="admin-module">
    <div className="admin-module-toolbar"><div><span>当前模块</span><b>{headings[module]} <small>{records.length} 条内容</small></b></div><div className="admin-module-actions"><label className="admin-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`搜索${headings[module]}`} /></label><button type="button" className="admin-primary" onClick={startNew}><Plus size={16} />新增{headings[module]}</button></div></div>
    <div className="admin-module-note">{beginnerTips[module]}{module === "news" && " 列表第一篇是资讯页的大卡片，用「置顶」或上移/下移调整顺序。"}{module === "products" && ` 列表前 ${featuredCount} 件显示在首页「核心产品」，用上移/下移调整。`}{language === "en" && " 当前编辑的是英文版内容，保存只更新英文站，不影响中文站。"}</div>
    {(module === "news" || module === "products") && language === "zh" && newsSync && <div className="admin-translate-bar"><label className="admin-translate-toggle"><input type="checkbox" checked={newsSync.autoTranslate} onChange={(event) => newsSync.onToggleAutoTranslate(event.target.checked)} />保存中文内容后自动翻译同步英文版</label><small>名称、简介和详情会自动译成英文写入英文站，图片保持不变；也可以点每条的「同步英文」手动补译或重译。</small></div>}
    {filteredRecords.length ? <div className="admin-record-grid">{filteredRecords.map(({ item, index }) => <article className="admin-record-card" key={`${item.slug || item.title || item.name || "record"}-${index}`}>
      {item.image && <div className="admin-record-image"><img src={item.image} alt="内容缩略图" /></div>}
      <div className="admin-record-info"><div className="admin-record-title-row"><h3>{item[titleKey[module]] || "未命名内容"}</h3>{module === "news" && <span className="admin-record-tag">{item.category || "未分类"}</span>}{module === "news" && index === 0 && <span className="admin-record-tag admin-record-tag-hot">大卡片展示</span>}{module === "products" && index < featuredCount && <span className="admin-record-tag admin-record-tag-hot">首页核心产品</span>}{module === "credentials" && <span className="admin-record-tag">{CREDENTIAL_CATEGORIES.find((category) => category.slug === credentialCategory(item))?.title}</span>}</div>
        <p>{module === "news" ? item.excerpt || "尚未填写文章摘要" : item.description || item.text || item.spec || item.type || item.customer || "点击编辑补充内容"}</p>
        {module === "news" && <small className="admin-record-meta">{item.date || "未设置日期"} · /news/{item.slug}</small>}
        {module === "products" && <small className="admin-record-meta">{item.spec || item.tag || "产品信息待补充"}</small>}
        {module === "cases" && <small className="admin-record-meta">{[item.customer, item.location].filter(Boolean).join(" · ")}</small>}
      </div><div className="admin-record-actions"><button className="admin-quiet-button" title="上移" disabled={index === 0 || saving} onClick={() => void moveRecord(index, -1)}><ArrowUp size={14} />上移</button><button className="admin-quiet-button" title="下移" disabled={index === records.length - 1 || saving} onClick={() => void moveRecord(index, 1)}><ArrowDown size={14} />下移</button>{(module === "news" || module === "products") && index > 0 && <button className="admin-quiet-button" title="移到最前" disabled={saving} onClick={() => void pinRecord(index)}><Pin size={14} />置顶</button>}{(module === "news" || module === "products") && language === "zh" && newsSync && <button className="admin-quiet-button" title="翻译并同步到英文版" disabled={newsSync.syncingSlug !== null} onClick={() => { if (window.confirm("翻译并同步到英文版吗？英文版里对这条的手动修改会被覆盖。")) void newsSync.onSyncArticle(item, index); }}>{newsSync.syncingSlug === item.slug ? <LoaderCircle size={14} className="spin" /> : <Globe2 size={14} />}{newsSync.syncingSlug === item.slug ? "翻译中…" : "同步英文"}</button>}<button className="admin-secondary" onClick={() => setForm({ value: { ...item, ...(module === "products" && !item.slug ? { slug: productSlug(item, index) } : {}), ...(module === "credentials" ? { category: credentialCategory(item) } : {}) }, index })}><Pencil size={14} />编辑</button><button className="admin-danger-button" onClick={() => void removeRecord(index)}><Trash2 size={14} />删除</button></div>
    </article>)}</div> : <div className="admin-module-empty"><ImagePlus size={28} /><b>{search ? "没有找到相关内容" : `还没有${headings[module]}`}</b><span>{search ? "换个关键词试试" : `点击“新增${headings[module]}”，按提示填写即可`}</span></div>}
    {form && <RecordForm module={module} initial={form.value} onClose={() => setForm(null)} onSave={saveRecord} saving={saving} />}
  </section>;
}
