import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { PagesContent } from "@/data/siteContent";

type PageKey = keyof PagesContent;

const pageMeta: { key: PageKey; label: string; where: string; href: string }[] = [
  { key: "products", label: "产品中心页", where: "官网「产品中心」页面顶部的大标题和说明", href: "/products" },
  { key: "applications", label: "行业应用页", where: "官网「行业应用 → 矿山连续输送」页面标题、说明和三张入口卡片", href: "/applications/mining-conveyor" },
  { key: "cases", label: "客户案例页", where: "官网「客户项目案例」页面顶部的大标题和说明", href: "/cases" },
  { key: "services", label: "服务介绍页", where: "官网「服务介绍」页面顶部的大标题和说明", href: "/services" },
  { key: "news", label: "行业资讯页", where: "官网「行业资讯」页面顶部的大标题和说明（文章本身在「行业资讯」模块编辑）", href: "/news" },
  { key: "credentials", label: "资质与专利页", where: "官网「资质与专利」总览页顶部的大标题和说明（三个证书栏目在「资质与专利」模块管理）", href: "/credentials" },
  { key: "contact", label: "联系业务页", where: "官网「联系业务」页面标题、说明和左侧黑色联系卡片文字", href: "/contact" },
];

/** 各内容页的标题/引言/卡片文案编辑，命名与前台页面一致。 */
export function PageTextModule({ pages, onSave, saving, language = "zh" }: {
  pages: PagesContent;
  onSave: (pages: PagesContent) => Promise<void>;
  saving: boolean;
  language?: "zh" | "en";
}) {
  const [draft, setDraft] = useState<PagesContent>(pages);
  useEffect(() => setDraft(pages), [pages]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(pages);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setPage = (key: PageKey, patch: Record<string, unknown>) =>
    setDraft((current) => ({ ...current, [key]: { ...current[key], ...patch } }));
  const cards = draft.applications.cards ?? [];
  const setCards = (next: typeof cards) => setPage("applications", { cards: next });
  const moveCard = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= cards.length) return;
    const next = [...cards];
    [next[index], next[target]] = [next[target], next[index]];
    setCards(next);
  };

  const save = async () => {
    for (const meta of pageMeta) {
      if (!draft[meta.key].title.trim()) { toast.error(`请填写${meta.label}的页面标题`); return; }
    }
    try { await onSave(draft); } catch { toast.error("保存失败，请稍后重试"); }
  };

  return <section className="page-text-module">
    <div className="admin-page-head">
      <div><p className="admin-eyebrow">PAGE TEXTS</p><h1>页面文案</h1><p>每个内容页顶部的大标题和说明文字都在这里改，改完保存即同步到{language === "en" ? "英文站" : "中文站"}。</p></div>
      <button className="admin-primary" type="button" onClick={() => void save()} disabled={saving || !dirty}><Save size={16} />{saving ? "保存中…" : dirty ? "保存页面文案" : "已保存"}</button>
    </div>
    {pageMeta.map((meta) => <article className="factory-admin-card" key={meta.key}>
      <header><span className="admin-brand-icon"><FileText size={18} /></span><div><h2>{meta.label}</h2><p>{meta.where}。<a href={meta.href} target="_blank" rel="noreferrer">预览前台页面 ↗</a></p></div></header>
      <div className="admin-fields">
        <label>页面大标题 <i className="admin-required-star">* 必填</i><input value={draft[meta.key].title} maxLength={80} onChange={(event) => setPage(meta.key, { title: event.target.value })} /></label>
        <label className="wide-field">页面说明（标题下方小字）<textarea rows={2} maxLength={500} value={draft[meta.key].intro} onChange={(event) => setPage(meta.key, { intro: event.target.value })} /></label>
        {meta.key === "contact" && <>
          <label>联系卡片标题<input value={draft.contact.cardTitle} maxLength={40} onChange={(event) => setPage("contact", { cardTitle: event.target.value })} /></label>
          <label>联系卡片说明<input value={draft.contact.cardText} maxLength={120} onChange={(event) => setPage("contact", { cardText: event.target.value })} /></label>
        </>}
      </div>
      {meta.key === "applications" && <div className="admin-sub-editor">
        <div className="factory-gallery-heading"><div><b>入口卡片</b><small>行业应用页的三张入口卡片，可增删、排序；链接填站内路径如 /products。</small></div>
          <button className="admin-secondary" type="button" onClick={() => setCards([...cards, { eyebrow: "", title: "", description: "", href: "/", action: "查看" }])}><Plus size={15} />添加卡片</button></div>
        {cards.map((card, index) => <div className="admin-sub-item" key={index}>
          <div className="admin-fields">
            <label>小标签<input value={card.eyebrow} placeholder="如 01 / 产品目录" onChange={(e) => setCards(cards.map((c, i) => i === index ? { ...c, eyebrow: e.target.value } : c))} /></label>
            <label>卡片标题<input value={card.title} onChange={(e) => setCards(cards.map((c, i) => i === index ? { ...c, title: e.target.value } : c))} /></label>
            <label className="wide-field">卡片说明<textarea rows={2} value={card.description} onChange={(e) => setCards(cards.map((c, i) => i === index ? { ...c, description: e.target.value } : c))} /></label>
            <label>点击跳转链接<input value={card.href} placeholder="/products" onChange={(e) => setCards(cards.map((c, i) => i === index ? { ...c, href: e.target.value } : c))} /></label>
            <label>按钮文字<input value={card.action} onChange={(e) => setCards(cards.map((c, i) => i === index ? { ...c, action: e.target.value } : c))} /></label>
          </div>
          <div className="admin-record-actions">
            <button className="admin-quiet-button" type="button" disabled={index === 0} onClick={() => moveCard(index, -1)}><ArrowUp size={14} />上移</button>
            <button className="admin-quiet-button" type="button" disabled={index === cards.length - 1} onClick={() => moveCard(index, 1)}><ArrowDown size={14} />下移</button>
            <button className="admin-danger-button" type="button" onClick={() => { if (window.confirm("确定删除这张卡片吗？")) setCards(cards.filter((_, i) => i !== index)); }}><Trash2 size={14} />删除</button>
          </div>
        </div>)}
      </div>}
    </article>)}
  </section>;
}
