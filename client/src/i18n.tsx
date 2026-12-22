import { cloneElement, createContext, Fragment, isValidElement, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Globe2 } from "lucide-react";

export type Language = "zh" | "en";
const translations: Record<string, string> = {
  "业务咨询": "Sales inquiries", "提交后业务团队将尽快与您联系。": "Our sales team will get back to you shortly after you submit.",
  "主导航": "Main navigation", "关于我们": "About us", "服务介绍": "Services", "产品展示": "Products", "厂区风采": "Our facility", "客户案例": "Case studies", "资质专利": "Credentials", "行业资讯": "Insights", "联系业务": "Contact sales", "语言切换": "Switch language", "关闭导航": "Close navigation", "打开导航": "Open navigation", "首页": "Home", "矿用传输带制造商首页": "Mining Conveyor Belt Manufacturer home",
  "核心产品展示": "Featured products", "上一个产品": "Previous product", "下一个产品": "Next product", "咨询产品详情": "Enquire about this product", "选择产品": "Select a product", "显示阻燃耐磨输送带": "Show flame-retardant, wear-resistant conveyor belt", "显示钢丝绳芯输送带": "Show steel cord conveyor belt", "显示耐热耐候输送带": "Show heat- and weather-resistant conveyor belt",
  "您的姓名": "Your name", "怎么称呼您": "How should we address you?", "公司 / 单位": "Company / organization", "单位名称": "Organization name", "电子邮箱": "Email address", "联系电话": "Phone number", "便于业务联系": "For follow-up", "需求简述": "How can we help?", "请简要说明矿山工况、产品需求或希望沟通的事项": "Briefly describe your site conditions, product needs, or what you would like to discuss.", "提交的信息仅用于回复本次咨询。请勿在留言中填写敏感或机密信息。": "Your information will only be used to respond to this inquiry. Please do not include sensitive or confidential information.", "正在提交…": "Submitting…", "提交咨询": "Send inquiry",
  "让每一次输送": "Every conveyor run", "都经得起": "built to withstand", "严苛工况": "demanding conditions", "为矿山连续输送场景提供可靠产品与专业服务": "Reliable products and professional support for continuous mining operations", "从工况理解开始，连接每一段生产力。": "We start by understanding your operating conditions—and keep production moving.", "了解我们": "About us", "可靠输送 · 专业制造 · 面向全球矿业": "Reliable conveying · Expert manufacturing · Serving mining worldwide", "矿山应用导向": "Built around mining", "围绕真实工况展开沟通": "Conversations grounded in real operating conditions", "产品与技术支持": "Product & technical support", "需求对接 · 选型协同": "Needs assessment · Selection support", "服务沟通入口": "A direct line to our team", "响应采购与项目需求": "Support for procurement and project needs", "示例网站内容": "Sample website content", "企业资料待核实替换": "Company information requires verification",
  "深耕输送场景，": "Built around conveying,", "与矿业生产同行。": "alongside mining operations.", "专注矿山输送场景，提供面向煤矿与矿业客户的输送带产品、选型支持与服务协同。公司介绍、产能和联系信息请替换为已核实的企业资料。": "Focused on mining conveyance, with conveyor belt products, selection support and coordinated services for coal and mining customers. Replace company, capacity and contact details with verified information.", "我们致力于让产品沟通更贴近现场需求，以清晰的技术交流和务实的服务协同，帮助客户从工况出发推进输送方案。": "We keep product discussions close to on-site needs. Clear technical communication and practical coordination help customers shape conveying solutions around their operating conditions.", "了解企业与服务": "Discover our company and services", "企业资料待补充": "Company information to be confirmed", "矿山": "Mining", "专注输送工况": "Focused on conveying conditions", "技术资料持续完善": "Technical information in development", "制造能力": "Manufacturing", "资料待企业补充": "Details to be provided by the company", "质量体系": "Quality systems", "资质信息待核实": "Credentials to be verified",
  "核心产品，": "Products engineered", "应对复杂工况。": "for demanding conditions.", "产品图片与技术参数均为可替换内容，正式上线前请使用真实产品图纸、检测资料与规格数据。": "Product images and specifications are placeholders. Replace them with verified drawings, test reports and specifications before launch.", "产品示意图，待替换为企业实物图片": "Product illustration; replace with an actual company product photo", "阻燃耐磨输送带示意图，待替换为企业实物图片": "Illustration of a flame-retardant, wear-resistant belt; replace with an actual product photo", "钢丝绳芯输送带示意图，待替换为企业实物图片": "Illustration of a steel cord belt; replace with an actual product photo", "耐热耐候输送带示意图，待替换为企业实物图片": "Illustration of a heat- and weather-resistant belt; replace with an actual product photo", "阻燃耐磨输送带": "Flame-retardant, wear-resistant conveyor belt", "钢丝绳芯输送带": "Steel cord conveyor belt", "耐热耐候输送带": "Heat- and weather-resistant conveyor belt", "矿山输送": "Mining conveyance", "长距离输送": "Long-distance conveying", "工况定制": "Site-specific solutions", "适配高负荷连续输送场景": "For demanding, continuous conveying operations", "长距离 · 高强度 · 稳定运行": "Long-distance · High-strength · Reliable operation", "适应多种物料与环境条件": "For varied materials and environmental conditions", "面向煤矿及矿山复杂工况的产品展示位。实际阻燃等级、性能参数与检测报告以企业真实资料为准。": "A product showcase for demanding coal and mining conditions. Confirm fire-resistance ratings, performance data and test reports against verified company documentation.", "展示高强力输送产品的结构特点与应用范围；具体技术规格待企业资料确认。": "An overview of high-strength conveyor construction and applications. Confirm technical specifications against company documentation.", "产品参数与适用温度范围需根据实际产品检测数据补充。": "Add product specifications and operating temperature ranges from verified test data.",
  "从需求沟通": "From the first conversation", "到项目协同。": "to project coordination.", "面向矿业客户": "For mining customers", "工况与选型沟通": "Operating conditions & selection", "围绕输送距离、物料特性、运行环境与工况约束，开展初步需求沟通。": "Discuss conveying distance, material properties, operating environment and site constraints to clarify initial requirements.", "提供产品资料、规格咨询与技术交流，具体服务边界以双方确认为准。": "Product information, specification guidance and technical discussions; scope to be agreed by both parties.", "项目协同服务": "Project coordination", "为采购与项目团队提供需求对接、资料沟通和交付协同入口。": "A point of contact for requirements, documentation and delivery coordination with procurement and project teams.",
  "生产现场 · 图片待替换": "Production site · image to be replaced", "制造现场，": "On the factory floor,", "值得亲眼看见。": "details matter.", "厂区风采板块将呈现企业真实制造环境、生产设备与团队风貌。目前图片为通用示意图，后续可替换为经授权的厂区实拍素材。": "This section will showcase the company's actual manufacturing environment, equipment and team. The current image is illustrative and should be replaced with authorized factory photography.", "预约业务沟通": "Arrange a business discussion", "工厂与设备": "Facilities & equipment", "生产与交付": "Production & delivery", "工业生产线示意图，待替换为企业厂区实拍": "Illustrative production line; replace with an actual factory photo",
  "面向大型项目，": "Experience for major projects,", "沉淀真实经验。": "built on real-world work.", "国企央企客户案例展示位。以下均为案例版式占位，暂不代表已合作客户或实际交付项目。": "Showcase area for enterprise case studies. The examples below are placeholders and do not imply existing customer relationships or completed projects.", "待补充授权案例": "Authorized case study to be added", "示例占位 · 非真实项目背书": "Illustrative placeholder · not a real project endorsement", "矿山输送项目场景示意图，非真实客户项目": "Illustrative mining conveyor scene, not a customer project", "已有成功项目？": "Have a project to share?", "提交案例资料": "Submit case information", "客户名称待补充": "Customer name to be confirmed", "项目地点待补充": "Project location to be confirmed", "大型矿业项目输送方案": "Conveying solution for a major mining project", "大型煤矿连续输送场景": "Continuous conveying for a large coal mine", "经客户授权后补充项目工况、供货范围及可公开成果。": "Add project conditions, scope of supply and shareable results with customer authorization.", "请补充经授权可公开的真实案例资料。": "Add genuine case-study information approved for publication.", "客户资料待核验": "Customer information to be verified",
  "以可核验的": "Trust built on", "资料建立信任。": "verifiable information.", "所有证书、专利和认证均需以真实有效文件为准。此处为结构占位，正式发布前请替换证书影像、名称、编号和有效期。": "All certificates, patents and certifications must be supported by current, valid documents. Replace placeholders with verified images, names, numbers and expiry dates before publication.", "咨询资质资料": "Ask about credentials", "企业资质证书": "Company certificates", "产品检测报告": "Product test reports", "发明专利": "Invention patents", "证书展示位": "Certificate placeholder", "检测资料位": "Test report placeholder", "知识产权展示位": "Intellectual property placeholder", "证书名称 / 编号待补充": "Certificate name / number to be added", "检测机构 / 报告信息待补充": "Testing body / report details to be added", "专利名称 / 专利号待补充": "Patent name / number to be added",
  "行业资讯，": "Industry insights,", "持续更新。": "updated regularly.", "查看文章示例": "View sample article", "资讯栏目": "News", "行业观察": "Industry watch", "技术资讯": "Technology", "选型参考": "Selection guide", "安全与运维": "Safety & operations", "材料技术": "Materials", "矿山输送带选型：从工况参数出发": "Choosing a mining conveyor belt: start with operating conditions", "关注矿山连续输送系统的日常维护": "Routine maintenance for continuous mining conveyor systems", "输送带覆盖层与骨架材料基础介绍": "Introduction to conveyor belt covers and carcass materials", "整理输送距离、带速、物料特性与环境条件等选型沟通要点。本文为示例内容，发布前请由企业技术团队审核。": "A guide to discussing conveying distance, belt speed, material properties and environmental conditions. This sample should be reviewed by the company's technical team before publication.", "从巡检、滚筒与托辊状态到清扫装置，梳理日常维护信息框架。请以适用规范和现场要求为准。": "An overview of inspections, pulley and idler condition, and cleaning systems. Follow applicable standards and site requirements.", "了解覆盖层和骨架层在产品结构中的作用，以及选型时需要核实的参数。": "Learn about the roles of belt covers and carcass layers, and the parameters to confirm during selection.", "资讯内容为页面示例，发布前请由企业核实、审核并替换为正式资讯。": "Sample news content. Verify, review and replace it with approved company news before publication.",
  "告诉我们您的": "Tell us about your", "输送需求。": "conveying needs.", "提交工况或采购需求，开启业务沟通。": "Share your operating conditions or procurement needs to start a conversation.", "公司地址": "Address", "公司地址待补充": "Address to be provided", "联系电话待补充": "Phone number to be provided", "企业邮箱": "Email", "企业邮箱待补充": "Email to be provided", "专业矿山输送产品与服务 · 服务信息待企业核实": "Mining conveyor products and services · Company details to be verified", "临时占位品牌": "placeholder brand", "矿用传输带制造商": "Mining Conveyor Belt Manufacturer", "关于企业与服务": "About the company and services",
  "返回资讯": "Back to insights", "资讯示例内容": "Sample news content", "本文为企业网站的行业资讯示例结构，正式发布前应由企业技术人员根据实际规范、产品资料和专业意见审阅。": "This is a sample industry article for the company website. Have technical staff review it against applicable standards, product documentation and professional guidance before publication.", "选型沟通建议": "Preparing for a product-selection discussion", "在沟通输送方案时，可准备输送距离、带宽、带速、物料特性、倾角、环境条件及设备运行要求等信息。具体参数边界应以现场数据、适用标准和供需双方确认内容为准。": "When discussing a conveying solution, prepare information such as conveying distance, belt width and speed, material properties, inclination, environmental conditions and equipment requirements. Confirm parameter limits using site data, applicable standards and agreement between the parties.", "以现场数据为依据": "Use site data as the basis", "矿山工况与项目条件各有差异，建议结合实际设备系统、检修计划和安全管理要求开展技术讨论，避免仅依据通用示例判断产品适用性。": "Mining and project conditions vary. Base technical discussions on the actual equipment, maintenance plans and safety requirements; do not judge product suitability from generic examples alone.", "示例文章 · 内容待企业技术团队审核与替换": "Sample article · review and replace with company-approved content",
  // 导航与页脚
  "产品中心": "Products", "输送带产品": "Conveyor Belt Products", "浏览矿用输送带系列与应用方向": "Browse our mining conveyor belt range", "查看长距离、高强度输送产品": "Long-distance, high-strength belts", "耐热耐候系列": "Heat- & Weather-Resistant Range", "面向多种物料与现场环境": "For varied materials and site conditions", "产品选型咨询": "Selection Consultation", "提交工况，联系业务团队": "Share your conditions with our team",
  "行业应用": "Applications", "从工况理解到选型沟通": "From site conditions to belt selection", "客户项目案例": "Project Cases", "了解已核实并获授权的案例": "Verified, authorized case studies", "厂区与制造": "Plant & Manufacturing", "查看制造现场与设备信息": "See our plant and equipment",
  "服务与资源": "Services & Resources", "产品支持与项目协同入口": "Product support and project coordination", "阅读矿山输送行业内容": "Mining conveying insights", "资质与专利": "Credentials & Patents", "查看经核实的企业资料": "Verified company credentials",
  "企业介绍": "Company Profile", "了解企业与矿业服务方向": "About the company and our mining services", "生产现场": "Production Floor", "走近厂区与团队": "Inside our plant and team", "开启项目与采购沟通": "Start a project or procurement conversation",
  "让每一段输送，都有清晰的沟通入口。": "A clear point of contact for every conveying run.", "专业矿山输送产品与服务": "Professional mining conveyor products & services", "返回顶部 ↑": "Back to top ↑",
  // 首页
  "探索核心产品": "Explore our products", "查看全部产品": "View all products", "核心产品": "Featured Products", "快速了解": "Quick Links", "从产品、服务到企业信息，按主题浏览详细页面。": "Browse products, services and company information by topic.",
  "服务与支持": "Services & Support", "工况沟通 · 技术支持 · 项目协同": "Site consultation · Technical support · Project coordination", "项目案例": "Project Cases", "浏览已核验并获授权的案例资料": "Verified, authorized case studies", "矿山输送与产品技术内容": "Mining conveying and product technology",
  "企业资料与案例": "Company information and cases", "以核实后内容为准": "based on verified information", "有项目需求？": "Have a project in mind?", "与我们聊聊。": "Talk to us.", "提供现场工况和产品需求，开启专业沟通。": "Share your site conditions and product needs to start a professional conversation.",
  "首页照片轮播控制": "Homepage photo carousel controls", "上一张": "Previous", "下一张": "Next",
  // 内容页
  "返回首页": "Back to home", "返回产品列表": "Back to products", "返回官网首页": "Back to homepage", "正在加载…": "Loading…",
  "矿山连续输送": "Continuous Mine Conveying", "围绕现场工况、输送设备与产品选型，整理矿业客户常用的沟通入口。具体适用条件以现场参数和技术确认结果为准。": "Key points of contact for mining customers, organized around site conditions, conveying equipment and belt selection. Suitability is subject to site parameters and technical confirmation.",
  "查看企业已获授权公开的项目案例与应用场景。案例信息仅展示已核验内容。": "Project cases and application scenarios approved for publication. Only verified information is shown.",
  "了解工况沟通、产品技术支持与项目协同服务。服务范围以双方确认内容为准。": "Operating-condition consultation, product technical support and project coordination. Scope is subject to mutual agreement.",
  "浏览矿山输送、材料与日常维护相关资讯。文章内容请以企业审核发布版本为准。": "Insights on mine conveying, materials and routine maintenance. Articles are published as reviewed by the company.",
  "查看经核实、获授权公开的企业资质、检测资料和知识产权信息。": "Verified company credentials, test documentation and intellectual property information approved for publication.",
  // 资质与专利三栏目
  "企业资质": "Company Qualifications", "质量体系认证证书": "Quality Management System Certificates",
  "企业主体资质与经营许可等证书资料，经核实后公开。": "Company qualifications and business licenses, published after verification.",
  "输送带产品性能检测与检验报告资料。": "Performance testing and inspection reports for our conveyor belt products.",
  "质量管理体系等体系认证证书资料。": "Quality management system and related system certification documents.",
  "查看栏目": "View section", "返回资质与专利": "Back to credentials", "点击查看大图": "View larger", "暂无图片": "No image yet",
  "该栏目暂无证书资料": "No documents in this section yet", "证书资料陆续补充中，如需查阅请联系业务团队。": "Documents are being added. Contact our team if you need to review them.",
  "关闭大图": "Close image", "查看企业资质证书资料": "Company qualification documents", "查看产品检测报告资料": "Product test report documents", "查看质量体系认证证书资料": "Quality system certificate documents",
  "01 / 产品目录": "01 / Product Catalog", "矿用输送带产品": "Mining Conveyor Belt Products", "根据物料、运距、环境等工况了解产品信息。": "Explore products by material, conveying distance, environment and other site conditions.", "浏览产品": "Browse products",
  "02 / 服务支持": "02 / Service Support", "准备现场参数，与业务和技术团队沟通选型需求。": "Prepare your site parameters and discuss selection with our sales and technical teams.", "了解服务": "Explore services",
  "03 / 项目参考": "03 / Project References", "应用案例": "Application Cases", "查看可公开的矿山连续输送项目资料。": "View published continuous mine conveying projects.", "查看案例": "View cases",
  "阅读文章": "Read article", "最新资讯": "Latest", "查看产品详情": "View product details", "资料信息待补充": "Details to be added",
  "按产品特点浏览矿山连续输送解决方案。技术参数和适用范围请以企业正式资料及工况沟通为准。": "Browse continuous mine conveying solutions by product features. Technical parameters and application ranges are subject to official company documentation and site consultation.",
  "联系业务团队": "Contact our team", "请简要填写工况或采购需求，提交后由业务团队跟进。": "Briefly describe your site conditions or procurement needs and our team will follow up.",
  "生产现场照片": "Production floor photos", "生产现场视频": "Production floor video", "生产现场图片或视频待上传": "Production photo or video to be uploaded",
  "正文内容待补充 · 请联系业务团队了解更多信息": "Full text to be added · Contact our team for more information",
  "这个页面暂时不可用。": "This page is not available.", "你访问的地址可能已更改，或内容尚未发布。可以返回首页继续浏览产品与服务信息。": "The address may have changed, or the content has not been published yet. Return to the homepage to browse our products and services.",
  // 表单与错误提示
  "留言已提交，我们会尽快与您联系。": "Your inquiry has been submitted. We will be in touch soon.", "提交未成功，请稍后重试。": "Submission failed. Please try again later.",
  "管理员登录已过期，请重新登录": "Admin session expired. Please sign in again.", "不支持的文件类型": "Unsupported file type",
};

const LanguageContext = createContext<{ language: Language; toggle: () => void }>({ language: "zh", toggle: () => undefined });

// 英文版独立 URL：/en/* 强制英文（URL 优先于本地偏好），中文版在根路径。
// 语言切换跳到对方语言的同一路由；首次访问根路径且无偏好时按浏览器语言决定。
export function isEnglishPath(pathname: string): boolean {
  return pathname === "/en" || pathname.startsWith("/en/");
}
export function stripLanguagePrefix(pathname: string): string {
  if (pathname === "/en") return "/";
  return pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
}
export function withLanguagePrefix(pathname: string, language: Language): string {
  const bare = stripLanguagePrefix(pathname);
  if (language === "zh") return bare;
  return bare === "/" ? "/en/" : `/en${bare}`;
}

function readStoredLanguage(): Language | null {
  try {
    const value = window.localStorage.getItem("site-language");
    return value === "en" || value === "zh" ? value : null;
  } catch { return null; }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // 首次渲染时定格：当前路径、已有偏好、是否需要按浏览器语言跳英文版。
  const boot = useRef<{ autoEnglish: boolean } | null>(null);
  if (boot.current === null) {
    const pathname = typeof window === "undefined" ? "/" : window.location.pathname;
    const stored = readStoredLanguage();
    boot.current = {
      autoEnglish: typeof window !== "undefined" && pathname === "/" && stored === null && /^en/i.test(window.navigator.language || ""),
    };
  }
  const [language, setLanguage] = useState<Language>(() => {
    if (typeof window !== "undefined" && isEnglishPath(window.location.pathname)) return "en";
    return readStoredLanguage() ?? "zh";
  });
  useEffect(() => {
    if (boot.current?.autoEnglish) {
      try { window.localStorage.setItem("site-language", "en"); } catch { /* ignore */ }
      window.location.replace("/en/");
      return;
    }
    document.documentElement.lang = language === "en" ? "en" : "zh-CN";
    document.title = language === "en" ? "Liangshan Shuipo Conveyor Belt Co., Ltd. | Mining Flame-Retardant Conveyor Belt Manufacturer" : "梁山水泊胶带股份有限公司｜矿用阻燃输送带制造商";
    document.querySelector('meta[name="description"]')?.setAttribute(
      "content",
      language === "en"
        ? "Liangshan Shuipo Conveyor Belt Co., Ltd. — manufacturer of flame-retardant mining conveyor belts. Products, applications, credentials and industry insights."
        : "梁山水泊胶带股份有限公司——矿用阻燃输送带制造商，产品中心、行业应用、资质专利与行业资讯。",
    );
    try { window.localStorage.setItem("site-language", language); } catch { /* Storage may be unavailable in private browsing. */ }
  }, [language]);
  // 前进/后退跨语言时，/en/* 始终英文（URL 优先于本地偏好）。
  useEffect(() => {
    const syncFromUrl = () => {
      if (isEnglishPath(window.location.pathname)) setLanguage("en");
    };
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);
  const toggle = () => {
    const next: Language = language === "zh" ? "en" : "zh";
    // 后台没有 /en/admin，站内原地切换；前台跳到对方语言的同一路由。
    if (window.location.pathname.startsWith("/admin")) { setLanguage(next); return; }
    try { window.localStorage.setItem("site-language", next); } catch { /* ignore */ }
    const target = withLanguagePrefix(window.location.pathname, next);
    window.location.assign(`${target}${window.location.search}${window.location.hash}`);
  };
  return <LanguageContext.Provider value={{ language, toggle }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() { return useContext(LanguageContext); }

export function translateText(text: string, language: Language) {
  if (language === "en") {
    const dynamic = text
      .replace(/^请求失败（(\d+)）$/, "Request failed ($1)")
      .replace(/^上传失败（(\d+)）$/, "Upload failed ($1)");
    if (dynamic !== text) return dynamic;
  }
  const leading = text.match(/^\s*/)?.[0] ?? "";
  const trailing = text.match(/\s*$/)?.[0] ?? "";
  const core = text.slice(leading.length, text.length - trailing.length);
  return `${leading}${language === "en" ? translations[core] ?? core : core}${trailing}`;
}

export function TranslateTree({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const visit = (node: ReactNode): ReactNode => {
    if (typeof node === "string") return translateText(node, language);
    if (Array.isArray(node)) return node.map((child, index) => {
      const key = isValidElement(child) && child.key !== null ? child.key : `translated-${index}`;
      return <Fragment key={key}>{visit(child)}</Fragment>;
    });
    if (!isValidElement<{ children?: ReactNode; [key: string]: unknown }>(node)) return node;
    const props: Record<string, unknown> = {};
    for (const attribute of ["aria-label", "placeholder", "alt", "title"]) {
      const value = node.props[attribute];
      if (typeof value === "string") props[attribute] = translateText(value, language);
    }
    if (node.props.children !== undefined) props.children = visit(node.props.children);
    return cloneElement(node, props);
  };
  return <>{visit(children)}</>;
}

export function LanguageSwitcher() {
  const { language, toggle } = useLanguage();
  return <button className="lang-button" type="button" onClick={toggle} aria-label={language === "zh" ? "切换至英语" : "Switch to Chinese"} title={language === "zh" ? "切换至英语" : "Switch to Chinese"}>
    <Globe2 size={15} aria-hidden="true" /> {language === "zh" ? "EN" : "ZH"}
  </button>;
}
