import { useEffect, useState } from "react";
import "@/admin.css";
import { ArrowLeft, Building2, ClipboardList, Factory, FileText, Globe2, LayoutDashboard, LoaderCircle, LogOut, Palette, Save, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminChangePassword, adminListInquiries, adminLogin, adminLogout, adminMe,
  adminSaveContent, fetchSiteContent, loadAdminSession, type AdminSession,
} from "@/lib/api";
import { defaultSiteContent, defaultSiteContentEn, type SiteContent } from "@/data/siteContent";
import { ContentModule, type ContentItem, type ContentKey } from "@/components/admin/ContentModule";
import { loadAutoTranslate, storeAutoTranslate, syncArticleToEnglish, syncProductToEnglish, TranslateSyncError } from "@/lib/translateSync";
import type { NewsItem, ProductItem } from "@/data/siteContent";
import { BrandHomeModule } from "@/components/admin/BrandHomeModule";
import { FactoryPageModule } from "@/components/admin/FactoryPageModule";
import { PageTextModule } from "@/components/admin/PageTextModule";

type Tab = "overview" | "company" | "brandHome" | "factory" | "pages" | ContentKey | "inquiries" | "permissions";
type EditLanguage = "zh" | "en";
const sections: { key: Tab; label: string; icon: typeof LayoutDashboard; group: string }[] = [
  { key: "overview", label: "后台概览", icon: LayoutDashboard, group: "工作台" },
  { key: "company", label: "企业信息", icon: Building2, group: "网站内容" },
  { key: "brandHome", label: "品牌与首页", icon: Palette, group: "网站内容" },
  { key: "products", label: "产品中心", icon: ClipboardList, group: "网站内容" },
  { key: "factory", label: "厂区与制造", icon: Factory, group: "网站内容" },
  { key: "cases", label: "客户项目案例", icon: ClipboardList, group: "网站内容" },
  { key: "services", label: "服务介绍", icon: FileText, group: "网站内容" },
  { key: "news", label: "行业资讯", icon: FileText, group: "网站内容" },
  { key: "credentials", label: "资质与专利", icon: ShieldCheck, group: "网站内容" },
  { key: "pages", label: "页面文案", icon: FileText, group: "网站内容" },
  { key: "inquiries", label: "客户留言", icon: ClipboardList, group: "客户沟通" },
  { key: "permissions", label: "账号与权限", icon: Users, group: "客户沟通" },
];

export default function Admin() {
  const [session, setSession] = useState<AdminSession | null>(() => loadAdminSession());
  const [checkingSession, setCheckingSession] = useState<boolean>(() => loadAdminSession() !== null);
  const [loginForm, setLoginForm] = useState({ username: "admin", password: "" });
  const [passwordForm, setPasswordForm] = useState({ oldPassword: "", newPassword: "", confirm: "" });
  const queryClient = useQueryClient();

  useEffect(() => {
    const stored = loadAdminSession();
    if (!stored) { setCheckingSession(false); return; }
    let cancelled = false;
    adminMe(stored.token)
      .then((me) => { if (!cancelled && !me) setSession(null); })
      .catch(() => { if (!cancelled) setSession(null); })
      .finally(() => { if (!cancelled) setCheckingSession(false); });
    return () => { cancelled = true; };
  }, []);

  const login = useMutation({
    mutationFn: () => adminLogin(loginForm.username, loginForm.password),
    onSuccess: (next) => { setSession(next); setLoginForm((f) => ({ ...f, password: "" })); },
    onError: (error) => toast.error(error.message || "登录失败，请稍后重试"),
  });
  const [editLanguage, setEditLanguage] = useState<EditLanguage>("zh");
  const savedContent = useQuery({
    queryKey: ["siteContent", editLanguage], queryFn: () => fetchSiteContent(editLanguage), enabled: session !== null,
  });
  const inquiries = useQuery({
    queryKey: ["adminInquiries", session?.token],
    queryFn: () => adminListInquiries(session!.token),
    enabled: session !== null,
  });
  const saveContent = useMutation({
    mutationFn: (next: SiteContent) => adminSaveContent(session!.token, next, editLanguage),
    onSuccess: () => {
      toast.success(editLanguage === "en" ? "已保存，英文官网已同步更新（中文站不受影响）" : "已保存，中文官网已同步更新");
      void queryClient.invalidateQueries({ queryKey: ["siteContent", editLanguage] });
    },
    onError: (error) => toast.error(error.message || "保存失败，请稍后重试"),
  });
  const changePassword = useMutation({
    mutationFn: () => adminChangePassword(session!.token, passwordForm.oldPassword, passwordForm.newPassword),
    onSuccess: () => {
      toast.success("密码已修改，其他设备的登录已注销");
      setPasswordForm({ oldPassword: "", newPassword: "", confirm: "" });
    },
    onError: (error) => toast.error(error.message || "修改密码失败"),
  });
  const logout = async () => {
    if (session) await adminLogout(session.token).catch(() => undefined);
    setSession(null);
  };
  const [tab, setTab] = useState<Tab>("overview");
  const [autoTranslate, setAutoTranslate] = useState<boolean>(() => loadAutoTranslate());
  const [syncingSlug, setSyncingSlug] = useState<string | null>(null);
  const syncNewsArticle = async (article: ContentItem, index: number): Promise<void> => {
    if (!session || syncingSlug) return;
    setSyncingSlug(article.slug);
    const toastId = toast.loading("正在翻译并同步英文版…");
    try {
      if (tab === "products") await syncProductToEnglish(session.token, article as unknown as ProductItem, index);
      else await syncArticleToEnglish(session.token, article as unknown as NewsItem, index);
      toast.success("英文版已同步更新", { id: toastId });
      void queryClient.invalidateQueries({ queryKey: ["siteContent", "en"] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "翻译同步失败，请稍后重试";
      const notConfigured = error instanceof TranslateSyncError && error.code === "not_configured";
      toast.error(notConfigured ? message : `英文版同步失败：${message}（中文文章已保存，不受影响）`, {
        id: toastId,
        duration: 12000,
        action: { label: "重试", onClick: () => void syncNewsArticle(article, index) },
      });
    } finally {
      setSyncingSlug(null);
    }
  };
  const fallbackContent = editLanguage === "en" ? defaultSiteContentEn : defaultSiteContent;
  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [companyDraft, setCompanyDraft] = useState(defaultSiteContent.company);
  const [companyErrors, setCompanyErrors] = useState<Record<string, string>>({});
  const activeSection = sections.find((section) => section.key === tab);

  useEffect(() => {
    if (savedContent.data && typeof savedContent.data === "object") {
      const raw = savedContent.data as Partial<SiteContent>;
      const merged = {
        ...fallbackContent, ...raw,
        company: { ...fallbackContent.company, ...raw.company },
        homepage: { ...fallbackContent.homepage, ...raw.homepage },
        factory: { ...fallbackContent.factory, ...raw.factory },
        pages: { ...fallbackContent.pages, ...raw.pages },
      } as SiteContent;
      setContent(merged);
      setCompanyDraft(merged.company);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedContent.data, editLanguage]);

  const save = async (next: SiteContent) => {
    await saveContent.mutateAsync(next);
    setContent(next);
  };
  const currentUser = session ? { name: session.username, role: "admin" as const } : null;
  const recordCount = content.products.length + content.cases.length + content.news.length + content.credentials.length + content.services.length;

  if (checkingSession) return <div className="admin-loading"><LoaderCircle className="spin" />正在确认管理员身份…</div>;
  if (!currentUser) return <div className="admin-gate"><a className="admin-return" href="/"><ArrowLeft size={15} /> 返回官网</a><form className="gate-card" onSubmit={(event) => { event.preventDefault(); login.mutate(); }}><div className="gate-icon"><ShieldCheck /></div><p className="admin-eyebrow">SECURE ADMIN PORTAL</p><h1>管理员登录</h1><p>使用本站管理员账号登录。后台不提供公开注册；连续输错 5 次将锁定 15 分钟。</p><label className="admin-login-field">用户名<input autoComplete="username" value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} required /></label><label className="admin-login-field">密码<input type="password" autoComplete="current-password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required /></label><button className="admin-primary" type="submit" disabled={login.isPending}>{login.isPending ? "正在登录…" : "登录"}</button></form></div>;

  return <div className="admin-app">
    <aside className="admin-sidebar">
      <a className="admin-logo" href="/"><span className="admin-logo-mark">KD</span><span><b>企业管理后台</b><small>MINING CONVEYOR CMS</small></span></a>
      {(["工作台", "网站内容", "客户沟通"] as const).map((group) => <div className="admin-nav-group" key={group}><div className="admin-side-title">{group}</div><nav>{sections.filter((section) => section.group === group).map((item) => <button className={tab === item.key ? "admin-nav-item active" : "admin-nav-item"} key={item.key} onClick={() => setTab(item.key)}><item.icon size={17} />{item.label}{item.key === "inquiries" && inquiries.data?.length ? <em>{inquiries.data.length}</em> : null}</button>)}</nav></div>)}
      <div className="admin-sidebar-bottom"><span className="admin-avatar">{(currentUser.name || "管").slice(0, 1)}</span><span><b>{currentUser.name || "管理员"}</b><small>项目管理员</small></span><button title="退出登录" onClick={() => void logout()}><LogOut size={16} /></button></div>
    </aside>
    <main className="admin-main"><header className="admin-topbar"><div><span>矿用传输带制造商</span><b>/</b><span>{activeSection?.label}</span></div><div className="admin-lang-switch" role="group" aria-label="编辑语言"><Globe2 size={15} /><button type="button" className={editLanguage === "zh" ? "active" : ""} onClick={() => setEditLanguage("zh")}>中文版</button><button type="button" className={editLanguage === "en" ? "active" : ""} onClick={() => setEditLanguage("en")}>英文版 EN</button></div><a href="/" target="_blank" rel="noreferrer">访问官网 ↗</a></header><div className="admin-content">
      {tab === "overview" && <><div className="admin-page-head"><div><p className="admin-eyebrow">CONTENT WORKSPACE</p><h1>网站内容管理</h1><p>选择左侧模块，按表单提示填写即可，不需要接触代码或 JSON。</p></div></div><div className="admin-welcome"><div><span>当前站点</span><h2>{content.company.name}</h2><p>新增或编辑内容，选择本机图片或视频并预览；点保存后，官网会自动同步更新。</p></div><ShieldCheck /></div><div className="admin-quick-start"><div><b>1</b><span><strong>选择栏目</strong><small>左侧点产品、资讯等模块</small></span></div><div><b>2</b><span><strong>填写内容</strong><small>点新增，按中文提示填写</small></span></div><div><b>3</b><span><strong>上传媒体</strong><small>选本机图片或视频并预览</small></span></div><div><b>4</b><span><strong>保存发布</strong><small>官网内容随即更新</small></span></div></div><div className="admin-stats"><button onClick={() => setTab("news")}><small>行业资讯</small><b>{content.news.length}</b><span>管理文章、图片与视频 →</span></button><button onClick={() => setTab("products")}><small>产品资料</small><b>{content.products.length}</b><span>维护产品图片与视频 →</span></button><button onClick={() => setTab("cases")}><small>客户案例</small><b>{content.cases.length}</b><span>维护项目案例 →</span></button><button onClick={() => setTab("company")}><small>全部内容条目</small><b>{recordCount}</b><span>更新企业资料 →</span></button></div><div className="admin-notice"><b>中英文怎么改</b><p>顶部可切换「中文版 / 英文版 EN」分别编辑，互不覆盖；行业资讯和产品保存中文后会自动翻译同步英文版（可在对应页面关闭或手动同步）。图片可点击选择、拖拽或粘贴上传，大图自动压缩；视频最大 32 MiB。删除内容不会自动删除已上传的媒体文件。当前正在编辑：{editLanguage === "en" ? "英文版" : "中文版"}。</p></div></>}
      {tab === "company" && <><div className="admin-page-head"><div><p className="admin-eyebrow">SITE PROFILE</p><h1>企业信息</h1><p>企业名称、简介、联系方式、页脚文案和搜索标题都在这里改（当前编辑{editLanguage === "en" ? "英文版" : "中文版"}）。<a href="/about" target="_blank" rel="noreferrer">预览企业介绍页 ↗</a></p></div><button className="admin-primary" onClick={() => {
        const errors: Record<string, string> = {};
        if (!companyDraft.name.trim()) errors.name = "请填写企业名称";
        if (companyDraft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(companyDraft.email.trim())) errors.email = "邮箱格式不对，如 name@company.com";
        if (companyDraft.phone && !/^[+\d][\d\s-]{5,}$/.test(companyDraft.phone.trim())) errors.phone = "电话格式不对，请填写数字（可带 + 和 -）";
        setCompanyErrors(errors);
        if (Object.keys(errors).length) { toast.error("企业信息有几项没填对，请看红色提示"); return; }
        void save({ ...content, company: companyDraft });
      }} disabled={saveContent.isPending}><Save size={16} />{saveContent.isPending ? "保存中…" : "保存企业信息"}</button></div><div className="admin-form-card"><div className="admin-fields"><label>企业名称 <i className="admin-required-star">* 必填</i><input value={companyDraft.name} onChange={(event) => setCompanyDraft({ ...companyDraft, name: event.target.value })} />{companyErrors.name && <small className="admin-field-error">{companyErrors.name}</small>}<small className="admin-field-hint">显示在页眉、页脚和企业介绍页标题</small></label><label>英文名称<input value={companyDraft.englishName} onChange={(event) => setCompanyDraft({ ...companyDraft, englishName: event.target.value })} /></label><label>品牌标语<input value={companyDraft.tagline} onChange={(event) => setCompanyDraft({ ...companyDraft, tagline: event.target.value })} /></label><label>联系电话<input value={companyDraft.phone} onChange={(event) => setCompanyDraft({ ...companyDraft, phone: event.target.value })} />{companyErrors.phone && <small className="admin-field-error">{companyErrors.phone}</small>}<small className="admin-field-hint">显示在首页联系条、企业介绍和联系页，可点击拨打</small></label><label>企业邮箱<input value={companyDraft.email} onChange={(event) => setCompanyDraft({ ...companyDraft, email: event.target.value })} />{companyErrors.email && <small className="admin-field-error">{companyErrors.email}</small>}</label><label>公司地址<input value={companyDraft.location} onChange={(event) => setCompanyDraft({ ...companyDraft, location: event.target.value })} /></label><label className="wide-field">企业简介<textarea rows={5} value={companyDraft.intro} onChange={(event) => setCompanyDraft({ ...companyDraft, intro: event.target.value })} /><small className="admin-field-hint">显示在「企业介绍」页面正文，可换行分段</small></label>
        <label>页脚文案<input value={companyDraft.footerText ?? ""} onChange={(event) => setCompanyDraft({ ...companyDraft, footerText: event.target.value })} /><small className="admin-field-hint">每个页面最底部 Logo 下方的一行字</small></label>
        <label>浏览器标签标题（SEO）<input value={companyDraft.seoTitle ?? ""} onChange={(event) => setCompanyDraft({ ...companyDraft, seoTitle: event.target.value })} /><small className="admin-field-hint">浏览器标签页和搜索引擎结果里显示的标题</small></label>
        <label className="wide-field">搜索描述（SEO）<textarea rows={2} value={companyDraft.seoDescription ?? ""} onChange={(event) => setCompanyDraft({ ...companyDraft, seoDescription: event.target.value })} /><small className="admin-field-hint">搜索引擎结果标题下方的简介，建议 80 字以内</small></label></div></div></>}
      {tab === "brandHome" && <BrandHomeModule key={editLanguage} company={content.company} homepage={content.homepage ?? fallbackContent.homepage} onSave={(company, homepage) => save({ ...content, company, homepage })} saving={saveContent.isPending} language={editLanguage} />}
      {tab === "factory" && <FactoryPageModule key={editLanguage} factory={content.factory ?? fallbackContent.factory} onSave={(factory) => save({ ...content, factory })} saving={saveContent.isPending} language={editLanguage} />}
      {tab === "pages" && <PageTextModule key={editLanguage} pages={content.pages ?? fallbackContent.pages} onSave={(pages) => save({ ...content, pages })} saving={saveContent.isPending} language={editLanguage} />}
      {["products", "cases", "news", "credentials", "services"].includes(tab) && <ContentModule key={`${tab}-${editLanguage}`} module={tab as ContentKey} records={(content[tab as ContentKey] as unknown as ContentItem[]) ?? []} onSave={(records) => save({ ...content, [tab]: records } as SiteContent)} saving={saveContent.isPending} language={editLanguage} featuredCount={content.homepage?.featuredCount ?? 2} newsSync={tab === "news" || tab === "products" ? { autoTranslate, onToggleAutoTranslate: (enabled) => { setAutoTranslate(enabled); storeAutoTranslate(enabled); toast.success(enabled ? "已开启：保存中文内容后自动翻译同步英文版" : "已关闭自动翻译，英文版需手动同步"); }, onSyncArticle: syncNewsArticle, syncingSlug } : undefined} />}
      {tab === "inquiries" && <><div className="admin-page-head"><div><p className="admin-eyebrow">PRIVATE BUSINESS LEADS</p><h1>客户留言</h1><p>仅项目管理员可读取；最多显示最近 200 条。请妥善保护访客联系信息。</p></div><button className="admin-secondary" onClick={() => void inquiries.refetch()}>刷新</button></div>{inquiries.isLoading ? <div className="admin-loading"><LoaderCircle className="spin" />正在读取…</div> : inquiries.error ? <div className="admin-notice"><b>读取失败</b><p>{inquiries.error.message}</p></div> : inquiries.data?.length ? <div className="inquiry-table-wrap"><table className="inquiry-table"><thead><tr><th>提交时间</th><th>姓名 / 单位</th><th>联系方式</th><th>需求内容</th></tr></thead><tbody>{inquiries.data.map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("zh-CN")}</td><td><b>{item.name}</b><small>{item.companyName || "单位未填写"}</small></td><td><a href={`mailto:${item.email}`}>{item.email}</a><small>{item.phone || "电话未填写"}</small></td><td className="inquiry-message">{item.message}</td></tr>)}</tbody></table></div> : <div className="admin-empty"><ClipboardList /><b>暂时没有客户留言</b><span>访客提交的咨询将显示在这里。</span></div>}</>}
      {tab === "permissions" && <><div className="admin-page-head"><div><p className="admin-eyebrow">ACCESS CONTROL</p><h1>账号与权限</h1><p>本站只有一个管理员账号；密码以哈希形式存放在数据库中，登录会话 12 小时过期。</p></div></div><div className="admin-permission-grid"><article><ShieldCheck /><h2>管理员账号</h2><p>可编辑官网内容、上传公开图片和视频并读取客户留言。公众只能浏览内容和提交咨询，无法读取留言或修改内容。</p><span>当前账号：{currentUser.name} · 管理员</span></article><article><Users /><h2>修改密码</h2><form className="admin-password-form" onSubmit={(event) => { event.preventDefault(); if (passwordForm.newPassword !== passwordForm.confirm) { toast.error("两次输入的新密码不一致"); return; } changePassword.mutate(); }}><label>当前密码<input type="password" autoComplete="current-password" value={passwordForm.oldPassword} onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })} required /></label><label>新密码（至少 10 位）<input type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} required minLength={10} /></label><label>再次输入新密码<input type="password" autoComplete="new-password" value={passwordForm.confirm} onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })} required /></label><button className="admin-primary" type="submit" disabled={changePassword.isPending}>{changePassword.isPending ? "正在修改…" : "修改密码"}</button></form></article><article className="admin-permission-note"><b>忘记密码怎么办</b><p>后台没有自助找回功能。忘记密码时联系网站维护者，在 Supabase 数据库中重置管理员密码哈希即可，内容和留言不受影响。</p></article></div></>}
    </div></main>
  </div>;
}
