import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

// GitHub Pages 没有 SPA 回退：把 index.html 复制为 404.html，
// 深链接刷新时 Pages 返回 404.html（即应用本体），前端路由再接管。
// 同时为每条公开路由生成静态入口页（<route>/index.html），使深链接
// 返回 200 而非 404 状态，搜索引擎才能正常收录；每页带自己的
// title/description/canonical/OG，数据取自烘焙的内容快照。
// 英文版独立 URL 在 /en/* 下（en/<route>/index.html），中英页面互加
// hreflang（zh-CN / en / x-default→中文），sitemap 含双语 URL 与
// xhtml:link alternates，构建时一并生成并回写 client/public/sitemap.xml。
const SITE_ORIGIN = "https://shuipobelt.com";
const COMPANY_ZH = "梁山水泊胶带股份有限公司";
const COMPANY_EN = "Liangshan Shuipo Conveyor Belt Co., Ltd.";

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type Lang = "zh" | "en";
type RouteMeta = { route: string; title: string; description: string; keywords: string; lastmod?: string; priority: string; product?: { name: string; description: string; image: string } };

// 百度/搜狗/360/神马仍参考 keywords 标签；自然融入核心词，不堆砌。
const KEYWORDS_ZH = "矿用输送带,阻燃输送带,钢丝绳芯输送带,PVC输送带,PVG输送带,煤矿输送带,输送带厂家,梁山水泊胶带";
const KEYWORDS_EN = "mining conveyor belt,flame retardant conveyor belt,steel cord conveyor belt,PVC conveyor belt,PVG conveyor belt,coal mine conveyor belt,conveyor belt manufacturer,Shuipo";

// 各站长平台 HTML 标签验证代码（seo-verification.json，留空不输出）。
const VERIFICATION_META: Record<string, string> = {
  baidu: "baidu-site-verification",
  "360": "360-site-verification",
  sogou: "sogou_site_verification",
  shenma: "shenma-site-verification",
  bing: "msvalidate.01",
};
function verificationTags(): string {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "seo-verification.json"), "utf8"));
    return Object.entries(VERIFICATION_META)
      .filter(([key]) => typeof cfg[key] === "string" && cfg[key].trim())
      .map(([key, name]) => `    <meta name="${name}" content="${escapeHtml(cfg[key].trim())}" />`)
      .join("\n");
  } catch { return ""; }
}

function routeMetas(lang: Lang): RouteMeta[] {
  const file = lang === "en" ? "seedContentEn.json" : "seedContent.json";
  const seedPath = path.resolve(import.meta.dirname, "client/src/data", file);
  const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  const company = lang === "en" ? COMPANY_EN : COMPANY_ZH;
  const sep = lang === "en" ? " | " : "｜";
  const metas: RouteMeta[] = [];
  const kw = lang === "en" ? KEYWORDS_EN : KEYWORDS_ZH;
  const page = (route: string, key: string, priority: string) => {
    const p = seed.pages?.[key] ?? {};
    metas.push({ route, title: `${p.title ?? key}${sep}${company}`, description: p.intro ?? "", keywords: kw, priority });
  };
  metas.push({
    route: "/",
    title: seed.company?.seoTitle?.trim() || `${company}${sep}${lang === "en" ? "Mining Flame-Retardant Conveyor Belt Manufacturer" : "矿用阻燃输送带制造商"}`,
    description: seed.company?.seoDescription?.trim() || "",
    keywords: kw,
    priority: "1.0",
  });
  page("/products", "products", "0.9");
  for (const product of seed.products ?? []) {
    metas.push({
      route: `/products/${product.slug}`,
      title: product.seoTitle?.trim() || `${product.name}${sep}${company}`,
      description: product.seoDescription?.trim() || product.spec || product.description || "",
      keywords: product.seoKeywords?.trim() || (lang === "en" ? `${product.name},mining conveyor belt,flame retardant conveyor belt,Shuipo` : `${product.name},矿用输送带,阻燃输送带,输送带厂家,梁山水泊胶带`),
      priority: "0.8",
      product: { name: product.name, description: product.seoDescription?.trim() || product.spec || "", image: product.image ?? "" },
    });
  }
  page("/applications/mining-conveyor", "applications", "0.7");
  page("/cases", "cases", "0.6");
  page("/services", "services", "0.7");
  page("/news", "news", "0.8");
  for (const article of seed.news ?? []) {
    metas.push({
      route: `/news/${article.slug}`,
      title: article.seoTitle?.trim() || `${article.title.trim()}${sep}${company}`,
      description: article.seoDescription?.trim() || article.excerpt || "",
      keywords: article.seoKeywords?.trim() || (lang === "en" ? "mining conveyor belt,flame retardant conveyor belt,Shuipo" : "矿用输送带,阻燃输送带,梁山水泊胶带"),
      lastmod: /^\d{4}-\d{2}-\d{2}$/.test(article.date ?? "") ? article.date : undefined,
      priority: "0.7",
    });
  }
  page("/credentials", "credentials", "0.6");
  if (lang === "en") {
    metas.push(
      { route: "/credentials/company", title: `Company Qualifications | ${company}`, description: "Company qualifications, business licenses and honors of Liangshan Shuipo Conveyor Belt Co., Ltd.", keywords: kw, priority: "0.5" },
      { route: "/credentials/test-reports", title: `Product Test Reports | ${company}`, description: "Performance testing and inspection reports for our mining conveyor belt products.", keywords: kw, priority: "0.5" },
      { route: "/credentials/quality-system", title: `Quality System Certifications | ${company}`, description: "Quality, environmental, occupational health & safety and intellectual property management system certifications.", keywords: kw, priority: "0.5" },
    );
  } else {
    metas.push(
      { route: "/credentials/company", title: `企业资质｜${company}`, description: "梁山水泊胶带股份有限公司企业资质与荣誉。", keywords: kw, priority: "0.5" },
      { route: "/credentials/test-reports", title: `产品检测报告｜${company}`, description: "矿用输送带产品检测报告。", keywords: kw, priority: "0.5" },
      { route: "/credentials/quality-system", title: `质量体系认证｜${company}`, description: "质量、环境、职业健康安全与知识产权管理体系认证。", keywords: kw, priority: "0.5" },
    );
  }
  metas.push(
    { route: "/factory", title: `${seed.factory?.title ?? (lang === "en" ? "Production & Manufacturing" : "生产现场与制造")}${sep}${company}`, description: seed.factory?.intro ?? "", keywords: kw, priority: "0.6" },
    { route: "/about", title: `${lang === "en" ? "About Us" : "关于我们"}${sep}${company}`, description: (seed.company?.intro ?? "").split("\n")[0], keywords: kw, priority: "0.6" },
    { route: "/contact", title: `${seed.pages?.contact?.title ?? (lang === "en" ? "Contact Us" : "联系我们")}${sep}${company}`, description: seed.pages?.contact?.intro ?? "", keywords: kw, priority: "0.7" },
  );
  return metas;
}

function pageUrl(lang: Lang, route: string): string {
  // 规范化：折叠重复斜杠、剥尾斜杠后统一补一个，保证 canonical /
  // hreflang / sitemap 三处 URL 完全一致且永不出现双斜杠。
  const clean = `/${route}`.replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  const bare = clean === "" ? "/" : `${clean}/`;
  return lang === "en" ? `${SITE_ORIGIN}/en${bare}` : `${SITE_ORIGIN}${bare}`;
}

function truncateDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= 160) return clean;
  const cut = clean.slice(0, 160);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut).trim();
}

const EN_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: COMPANY_EN,
      alternateName: "SHUIPO Conveyor Belt",
      url: `${SITE_ORIGIN}/en/`,
      logo: "https://qajucspmxnbitsfvnpzy.supabase.co/storage/v1/object/public/kuangdai-media/migrated/9bb976d8-ce41-4066-90e1-0122939f9130_06949836.webp",
      description: "Manufacturer of flame-retardant mining conveyor belts, supplying coal mines and mining customers with belt products, selection support and related services.",
    },
    { "@type": "WebSite", name: COMPANY_EN, url: `${SITE_ORIGIN}/en/`, inLanguage: ["en", "zh-CN"] },
  ],
});


function faqJsonLd(lang: Lang, meta: RouteMeta): string {
  if (!meta.route.startsWith("/products/")) return "";
  const name = meta.product?.name ?? meta.title.split(lang === "en" ? " | " : "｜")[0];
  const qa = lang === "en" ? [
    [`What information is needed for a quotation of ${name}?`, "Please send belt width, tensile strength, total length, cover thickness if applicable, splice preference and a short description of the duty: material, incline, moisture and loading conditions. We will reply with a recommendation and pricing."],
    [`Can ${name} be customized?`, "Yes. Width, strength grade, cover thickness and length can be produced to your conveyor's requirements. Confirm the exact specification with our team before ordering."],
    [`How do I verify flame-retardant and antistatic performance?`, "Ask us for the current test reports for the exact grade you are buying, and check them against your local mining authority's requirements, as standards differ by country."],
    [`How can I contact Shuipo for ${name}?`, "Use the contact page on this website or email us with your duty details and required specification, and we will respond with selection advice and a quotation."],
  ] : [
    [`${name}询价需要提供哪些信息？`, "请提供带宽、拉伸强度、总长度、覆盖胶厚度（如适用）、接头方式，以及工况说明：物料、倾角、湿度与落料条件。我们会回复选型建议与报价。"],
    [`${name}可以定制吗？`, "可以。带宽、强度等级、覆盖胶厚度和长度均可按您的输送机要求生产，下单前请与我们确认准确规格。"],
    [`如何核实阻燃与抗静电性能？`, "请向我们索取所购具体规格的最新检测报告，并对照当地矿山监管要求核对，各国标准有所不同。"],
    [`如何联系水泊胶带咨询${name}？`, "通过本站联系页面或邮件发送工况与规格需求，我们会回复选型建议与报价。"],
  ];
  const ld = { "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}


// 静态正文（noscript）：SPA 正文靠 JS 渲染，不执行 JS 的爬虫
// （豆包 Bytespider 等 AI 爬虫）只能读到空壳。每条预渲染路由
// 注入与该页对应的 h1/简介/产品列表/联系方式/内链，正常浏览器
// 不显示 noscript，不影响渲染。
const seedCache: Partial<Record<Lang, any>> = {};
function loadSeed(lang: Lang): any {
  if (!seedCache[lang]) {
    const file = lang === "en" ? "seedContentEn.json" : "seedContent.json";
    seedCache[lang] = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "client/src/data", file), "utf8"));
  }
  return seedCache[lang];
}
function staticNoscript(lang: Lang, meta: RouteMeta): string {
  const seed = loadSeed(lang);
  const en = lang === "en";
  const prefix = en ? "/en" : "";
  const heading = meta.title.split(en ? " | " : "｜")[0];
  const intro = (seed.company?.intro ?? "").split("\n")[0];
  const desc = meta.description && meta.description !== intro ? `<p>${escapeHtml(meta.description)}</p>` : "";
  const products = (seed.products ?? []).map((p: any) =>
    `        <li><a href="${SITE_ORIGIN}${prefix}/products/${p.slug}/">${escapeHtml(p.name)}</a></li>`).join("\n");
  const nav = en
    ? [["/", "Home"], ["/products/", "Products"], ["/news/", "News"], ["/about/", "About Us"], ["/contact/", "Contact"]]
    : [["/", "首页"], ["/products/", "产品中心"], ["/news/", "行业资讯"], ["/about/", "关于我们"], ["/contact/", "联系我们"]];
  const links = nav.map(([r, label]) => `        <a href="${SITE_ORIGIN}${prefix}${r}">${label}</a>`).join("\n");
  const contact = en
    ? `Address: Hangai Industrial Park, Liangshan, Shandong, China; Phone: <a href="tel:18766865555">18766865555</a>; Email: <a href="mailto:xiangwei1222@163.com">xiangwei1222@163.com</a>`
    : `地址：山东省梁山韩垓工业园；电话：<a href="tel:18766865555">18766865555</a>；邮箱：<a href="mailto:xiangwei1222@163.com">xiangwei1222@163.com</a>`;
  return `<noscript>
      <h1>${escapeHtml(heading)}</h1>
      ${desc}
      <p>${escapeHtml(intro)}</p>
      <h2>${en ? "Products" : "主营产品"}</h2>
      <ul>
${products}
      </ul>
      <p>${contact}</p>
      <nav>
${links}
      </nav>
    </noscript>`;
}

function renderPage(template: string, lang: Lang, meta: RouteMeta): string {
  const url = pageUrl(lang, meta.route);
  const zhUrl = pageUrl("zh", meta.route);
  const enUrl = pageUrl("en", meta.route);
  const title = escapeHtml(meta.title);
  const description = escapeHtml(truncateDescription(meta.description));
  let html = template
    .replace(/<html lang="[^"]*">/, `<html lang="${lang === "en" ? "en" : "zh-CN"}">`)
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<meta name="keywords" content=")[^"]*(")/, `$1${escapeHtml(meta.keywords)}$2`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<link rel="alternate" hreflang="zh-CN" href=")[^"]*(")/, `$1${zhUrl}$2`)
    .replace(/(<link rel="alternate" hreflang="en" href=")[^"]*(")/, `$1${enUrl}$2`)
    .replace(/(<link rel="alternate" hreflang="x-default" href=")[^"]*(")/, `$1${zhUrl}$2`)
    .replace(/(<meta property="og:locale" content=")[^"]*(")/, `$1${lang === "en" ? "en_US" : "zh_CN"}$2`)
    .replace(/(<meta property="og:locale:alternate" content=")[^"]*(")/, `$1${lang === "en" ? "zh_CN" : "en_US"}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${description}$2`);
  const faq = faqJsonLd(lang, meta);
  if (faq) html = html.replace("</head>", `${faq}\n  </head>`);
  if (meta.product) {
    const img = meta.product.image.startsWith("/") ? `${SITE_ORIGIN}${meta.product.image}` : meta.product.image;
    const ld = { "@context": "https://schema.org", "@type": "Product", name: meta.product.name,
      description: meta.product.description, ...(img ? { image: img } : {}), url,
      brand: { "@type": "Brand", name: lang === "en" ? "SHUIPO" : "水泊胶带" },
      manufacturer: { "@type": "Organization", name: lang === "en" ? COMPANY_EN : COMPANY_ZH, url: SITE_ORIGIN } };
    html = html.replace("</head>", `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n  </head>`);
  }
  const verify = verificationTags();
  if (verify) html = html.replace("</head>", `${verify}\n  </head>`);
  if (lang === "en") {
    html = html
      .replace(/(<meta property="og:site_name" content=")[^"]*(")/, `$1${COMPANY_EN}$2`)
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${EN_JSON_LD}</script>`);
  }
  // 模板自带中文 noscript，按路由/语言替换为本页静态正文。
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, staticNoscript(lang, meta));
  return html;
}

function buildSitemap(zh: RouteMeta[], en: RouteMeta[]): string {
  const zhByRoute = new Map(zh.map((m) => [m.route, m]));
  const enByRoute = new Map(en.map((m) => [m.route, m]));
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  // 中英路由取并集：任一语言独有的页面也进 sitemap，
  // hreflang 只指向真实存在的对应页，避免指向 404。
  for (const route of new Set([...zhByRoute.keys(), ...enByRoute.keys()])) {
    const zhMeta = zhByRoute.get(route);
    const enMeta = enByRoute.get(route);
    const zhUrl = pageUrl("zh", route);
    const enUrl = pageUrl("en", route);
    const alternates =
      (zhMeta ? `<xhtml:link rel="alternate" hreflang="zh-CN" href="${zhUrl}"/>` : "") +
      (enMeta ? `<xhtml:link rel="alternate" hreflang="en" href="${enUrl}"/>` : "") +
      `<xhtml:link rel="alternate" hreflang="x-default" href="${zhMeta ? zhUrl : enUrl}"/>`;
    const lastmod = zhMeta?.lastmod ?? enMeta?.lastmod;
    const priority = zhMeta?.priority ?? enMeta?.priority ?? "0.5";
    const tail = `${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<priority>${priority}</priority>`;
    if (zhMeta) lines.push(`  <url><loc>${zhUrl}</loc>${alternates}${tail}</url>`);
    if (enMeta) lines.push(`  <url><loc>${enUrl}</loc>${alternates}${tail}</url>`);
  }
  lines.push("</urlset>", "");
  return lines.join("\n");
}

function spaFallbackPlugin(): Plugin {
  return {
    name: "spa-404-fallback",
    closeBundle() {
      const outDir = path.resolve(import.meta.dirname, "dist");
      const index = path.join(outDir, "index.html");
      if (!fs.existsSync(index)) return;
      const template = fs.readFileSync(index, "utf8");
      const zh = routeMetas("zh");
      const en = routeMetas("en");
      // 首页（中文根路径）也走同一套渲染，保证 hreflang 与子页一致。
      for (const [lang, metas] of [["zh", zh], ["en", en]] as const) {
        for (const meta of metas) {
          const html = renderPage(template, lang, meta);
          const dir = lang === "en"
            ? path.join(outDir, "en", meta.route)
            : path.join(outDir, meta.route);
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, "index.html"), html);
        }
      }
      fs.copyFileSync(index, path.join(outDir, "404.html"));
      const sitemap = buildSitemap(zh, en);
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);
      // 回写源码里的 sitemap，保持仓库与线上一致（下次构建 public 拷贝会被上面覆盖）。
      fs.writeFileSync(path.resolve(import.meta.dirname, "client/public/sitemap.xml"), sitemap);
      const txt = zh.map((m) => pageUrl("zh", m.route)).join("\n") + "\n";
      fs.writeFileSync(path.join(outDir, "sitemap.txt"), txt);
      fs.writeFileSync(path.resolve(import.meta.dirname, "client/public/sitemap.txt"), txt);
    },
  };
}

export default defineConfig({
  // 自定义域名部署用 "/"；部署到 github.io/<repo>/ 子路径时
  // 构建前设置 VITE_BASE_PATH=/<repo>/（注意站内链接为根路径，
  // 子路径部署建议绑定自定义域名，见 README）。
  base: process.env.VITE_BASE_PATH || "/",
  plugins: [react(), tailwindcss(), spaFallbackPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
  },
  server: { host: true, port: Number(process.env.PORT || 3000) },
  preview: { host: true, port: Number(process.env.PORT || 4173) },
});
