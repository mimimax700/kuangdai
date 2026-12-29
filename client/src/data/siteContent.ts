import seedContent from "./seedContent.json";
import seedContentEn from "./seedContentEn.json";

export const company = {
  name: "矿用传输带制造商",
  englishName: "MINING CONVEYOR SYSTEMS",
  tagline: "让每一次输送，都经得起严苛工况",
  intro: "专注矿山输送场景，提供面向煤矿与矿业客户的输送带产品、选型支持与服务协同。公司介绍、产能和联系信息请替换为已核实的企业资料。",
  location: "公司地址待补充",
  phone: "联系电话待补充",
  email: "企业邮箱待补充",
  logo: "",
  logoEn: "/logo-en.svg",
  footerText: "专业矿山输送产品与服务",
  seoTitle: "梁山水泊胶带股份有限公司｜矿用阻燃输送带制造商",
  seoDescription: "梁山水泊胶带股份有限公司——矿用阻燃输送带制造商，产品中心、行业应用、资质专利与行业资讯。",
};

export type ProductItem = { slug: string; name: string; english: string; spec: string; description: string; image: string; tag: string; video?: string; seoTitle?: string; seoDescription?: string; seoKeywords?: string };
export const products: ProductItem[] = [
  { slug: "flame-retardant", name: "阻燃耐磨输送带", english: "FLAME-RETARDANT", spec: "适配高负荷连续输送场景", description: "面向煤矿及矿山复杂工况的产品展示位。实际阻燃等级、性能参数与检测报告以企业真实资料为准。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/d4f0d530-070f-4a1d-801e-180a64ebc650_877794c6.webp", tag: "矿山输送" },
  { slug: "steel-cord-belt", name: "钢丝绳芯输送带", english: "STEEL CORD BELT", spec: "长距离 · 高强度 · 稳定运行", description: "展示高强力输送产品的结构特点与应用范围；具体技术规格待企业资料确认。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp", tag: "长距离输送" },
  { slug: "heat-weather-resistant", name: "耐热耐候输送带", english: "HEAT & WEATHER RESISTANT", spec: "适应多种物料与环境条件", description: "产品参数与适用温度范围需根据实际产品检测数据补充。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/0a930370-ef3a-4f7c-ac18-414e9d153006_79c96f70.webp", tag: "工况定制" },
];
export const services = [
  { number: "01", title: "工况与选型沟通", text: "围绕输送距离、物料特性、运行环境与工况约束，开展初步需求沟通。" },
  { number: "02", title: "产品与技术支持", text: "提供产品资料、规格咨询与技术交流，具体服务边界以双方确认为准。" },
  { number: "03", title: "项目协同服务", text: "为采购与项目团队提供需求对接、资料沟通和交付协同入口。" },
];
export type NewsItem = { slug: string; category: string; date: string; title: string; excerpt: string; body?: string; image?: string; video?: string; seoTitle?: string; seoDescription?: string; seoKeywords?: string };
export const news: NewsItem[] = [
  { slug: "conveyor-selection", category: "选型参考", date: "资讯栏目", title: "矿山输送带选型：从工况参数出发", excerpt: "整理输送距离、带速、物料特性与环境条件等选型沟通要点。本文为示例内容，发布前请由企业技术团队审核。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp", body: "本文为企业网站的行业资讯示例结构，正式发布前应由企业技术人员根据实际规范、产品资料和专业意见审阅。\n\n在沟通输送方案时，可准备输送距离、带宽、带速、物料特性、倾角、环境条件及设备运行要求等信息。具体参数边界应以现场数据、适用标准和供需双方确认内容为准。\n\n矿山工况与项目条件各有差异，建议结合实际设备系统、检修计划和安全管理要求开展技术讨论，避免仅依据通用示例判断产品适用性。" },
  { slug: "mine-safety", category: "安全与运维", date: "行业观察", title: "关注矿山连续输送系统的日常维护", excerpt: "从巡检、滚筒与托辊状态到清扫装置，梳理日常维护信息框架。请以适用规范和现场要求为准。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp", body: "连续输送系统的日常维护应以现场设备、运行环境和适用规程为依据。\n\n巡检中可关注输送带运行状态、滚筒与托辊、清扫装置及沿线安全设施，发现异常时按现场管理流程及时记录和处理。具体周期与检查项目应由企业专业人员结合实际工况确定。" },
  { slug: "belt-material", category: "材料技术", date: "技术资讯", title: "输送带覆盖层与骨架材料基础介绍", excerpt: "了解覆盖层和骨架层在产品结构中的作用，以及选型时需要核实的参数。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp", body: "输送带通常由覆盖层与骨架层等部分构成，不同材料与结构设计对应不同的使用条件。\n\n选型沟通时应核实物料、温度、环境、张力和设备条件等现场参数，并以实际产品检测资料及技术确认结果为准。" },
];
export type CredentialItem = { title: string; type: string; code: string; image?: string; category?: string };
export const credentials: CredentialItem[] = [
  { title: "企业资质证书", type: "证书展示位", code: "证书名称 / 编号待补充", category: "company" },
  { title: "产品检测报告", type: "检测资料位", code: "检测机构 / 报告信息待补充", category: "test-reports" },
  { title: "质量体系认证证书", type: "证书展示位", code: "证书名称 / 编号待补充", category: "quality-system" },
];
export type CaseItem = { title: string; customer: string; location: string; description: string; image: string; video?: string };
export const cases: CaseItem[] = [
  { title: "大型矿业项目输送方案", customer: "客户名称待补充", location: "项目地点待补充", description: "经客户授权后补充项目工况、供货范围及可公开成果。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/d1f8bed7-95eb-4f73-a717-917c667942c1_23b3364b.webp" },
  { title: "大型煤矿连续输送场景", customer: "客户资料待核验", location: "项目地点待补充", description: "请补充经授权可公开的真实案例资料。", image: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/bc0cb3c1-154e-4190-9ee5-58a8fd12144d_4ced32de.webp" },
];

export type HomepageContent = {
  heroImages: string[]; heroVideo: string; heroImage?: string;
  heroTitleLine1: string; heroTitleLine2: string; heroTitleAccent: string;
  heroDescription: string; heroFootnote: string;
  trustItems: { title: string; detail: string }[]; trustNote: string;
  featuredTitle: string; featuredCount: number;
  shortcutsTitle: string; shortcutsIntro: string;
  shortcuts: { title: string; detail: string; href: string }[];
  contactTitle: string; contactText: string;
};
export const homepage: HomepageContent = {
  heroImages: [], heroVideo: "",
  heroTitleLine1: "让每一次输送", heroTitleLine2: "都经得起", heroTitleAccent: "严苛工况",
  heroDescription: "为矿山连续输送场景提供可靠产品与专业服务\n从工况理解开始，连接每一段生产力。",
  heroFootnote: "可靠输送 · 专业制造 · 面向全球矿业",
  trustItems: [
    { title: "矿山应用导向", detail: "围绕真实工况展开沟通" },
    { title: "产品与技术支持", detail: "需求对接 · 选型协同" },
    { title: "服务沟通入口", detail: "响应采购与项目需求" },
  ],
  trustNote: "企业资料与案例\n以核实后内容为准",
  featuredTitle: "核心产品", featuredCount: 2,
  shortcutsTitle: "快速了解", shortcutsIntro: "从产品、服务到企业信息，按主题浏览详细页面。",
  shortcuts: [
    { title: "服务与支持", detail: "工况沟通 · 技术支持 · 项目协同", href: "/services" },
    { title: "项目案例", detail: "浏览已核验并获授权的案例资料", href: "/cases" },
    { title: "行业资讯", detail: "矿山输送与产品技术内容", href: "/news" },
  ],
  contactTitle: "有项目需求？\n与我们聊聊。", contactText: "提供现场工况和产品需求，开启专业沟通。",
};
export type PageText = { title: string; intro: string };
export type PagesContent = {
  products: PageText;
  applications: PageText & { cards: { eyebrow: string; title: string; description: string; href: string; action: string }[] };
  cases: PageText; services: PageText; news: PageText; credentials: PageText;
  contact: PageText & { cardTitle: string; cardText: string };
};
export const pages: PagesContent = {
  products: { title: "矿用输送带产品", intro: "按产品特点浏览矿山连续输送解决方案。技术参数和适用范围请以企业正式资料及工况沟通为准。" },
  applications: { title: "矿山连续输送", intro: "围绕现场工况、输送设备与产品选型，整理矿业客户常用的沟通入口。具体适用条件以现场参数和技术确认结果为准。", cards: [
    { eyebrow: "01 / 产品目录", title: "矿用输送带产品", description: "根据物料、运距、环境等工况了解产品信息。", href: "/products", action: "浏览产品" },
    { eyebrow: "02 / 服务支持", title: "工况与选型沟通", description: "准备现场参数，与业务和技术团队沟通选型需求。", href: "/services", action: "了解服务" },
    { eyebrow: "03 / 项目参考", title: "应用案例", description: "查看可公开的矿山连续输送项目资料。", href: "/cases", action: "查看案例" },
  ] },
  cases: { title: "客户项目案例", intro: "查看企业已获授权公开的项目案例与应用场景。案例信息仅展示已核验内容。" },
  services: { title: "服务介绍", intro: "了解工况沟通、产品技术支持与项目协同服务。服务范围以双方确认内容为准。" },
  news: { title: "行业资讯", intro: "浏览矿山输送、材料与日常维护相关资讯。文章内容请以企业审核发布版本为准。" },
  credentials: { title: "资质与专利", intro: "查看经核实、获授权公开的企业资质、检测资料和知识产权信息。" },
  contact: { title: "联系业务团队", intro: "请简要填写工况或采购需求，提交后由业务团队跟进。", cardTitle: "业务咨询", cardText: "提交后业务团队将尽快与您联系。" },
};
export type FactoryPageContent = { title: string; intro: string; heading: string; description: string; image: string; video: string; galleryImages: string[] };
export const factory: FactoryPageContent = {
  title: "生产现场与制造",
  intro: "通过企业授权的实拍资料，介绍生产环境、设备与交付协同。",
  heading: "企业制造现场",
  description: "本栏目待企业提供并审核真实厂区照片和制造资料；当前页面不展示未经核实的产能或认证信息。",
  image: "",
  video: "",
  galleryImages: [],
};
export type SiteContent = {
  company: typeof company;
  homepage: HomepageContent;
  pages: PagesContent;
  factory: FactoryPageContent;
  products: ProductItem[];
  services: typeof services;
  news: NewsItem[];
  credentials: CredentialItem[];
  cases: CaseItem[];
};
// 真实内容快照作为首屏默认，避免占位内容闪现；后台保存后以数据库内容为准。
export const defaultSiteContent = seedContent as unknown as SiteContent;
export const defaultSiteContentEn = seedContentEn as unknown as SiteContent;
export function getDefaultSiteContent(language: "zh" | "en"): SiteContent {
  return language === "en" ? defaultSiteContentEn : defaultSiteContent;
}
