import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

// GitHub Pages 没有 SPA 回退：把 index.html 复制为 404.html，
// 深链接刷新时 Pages 返回 404.html（即应用本体），前端路由再接管。
// 同时为每条公开路由生成静态入口页（<route>/index.html），使深链接
// 返回 200 而非 404 状态，搜索引擎才能正常收录；每页带自己的
// title/description/canonical/OG，数据取自烘焙的内容快照 seedContent.json。
const SITE_ORIGIN = "https://kuangdai.duckdns.org";
const COMPANY = "梁山水泊胶带股份有限公司";

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

type RouteMeta = { route: string; title: string; description: string };

function routeMetas(): RouteMeta[] {
  const seedPath = path.resolve(import.meta.dirname, "client/src/data/seedContent.json");
  const seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  const metas: RouteMeta[] = [];
  const page = (route: string, key: string) => {
    const p = seed.pages?.[key] ?? {};
    metas.push({ route, title: `${p.title ?? key}｜${COMPANY}`, description: p.intro ?? "" });
  };
  page("/products", "products");
  for (const product of seed.products ?? []) {
    metas.push({
      route: `/products/${product.slug}`,
      title: `${product.name}｜${COMPANY}`,
      description: product.description ?? product.spec ?? "",
    });
  }
  page("/applications/mining-conveyor", "applications");
  page("/cases", "cases");
  page("/services", "services");
  page("/news", "news");
  for (const article of seed.news ?? []) {
    metas.push({
      route: `/news/${article.slug}`,
      title: article.seoTitle?.trim() || `${article.title}｜${COMPANY}`,
      description: article.seoDescription?.trim() || article.excerpt || "",
    });
  }
  page("/credentials", "credentials");
  metas.push(
    { route: "/credentials/company", title: `企业资质｜${COMPANY}`, description: "梁山水泊胶带股份有限公司企业资质与荣誉。" },
    { route: "/credentials/test-reports", title: `产品检测报告｜${COMPANY}`, description: "矿用输送带产品检测报告。" },
    { route: "/credentials/quality-system", title: `质量体系认证｜${COMPANY}`, description: "质量、环境、职业健康安全与知识产权管理体系认证。" },
    { route: "/factory", title: `${seed.factory?.title ?? "生产现场与制造"}｜${COMPANY}`, description: seed.factory?.intro ?? "" },
    { route: "/about", title: `关于我们｜${COMPANY}`, description: (seed.company?.intro ?? "").split("\n")[0] },
    { route: "/contact", title: `联系我们｜${COMPANY}`, description: seed.pages?.contact?.intro ?? "" },
  );
  return metas;
}

function spaFallbackPlugin(): Plugin {
  return {
    name: "spa-404-fallback",
    closeBundle() {
      const outDir = path.resolve(import.meta.dirname, "dist");
      const index = path.join(outDir, "index.html");
      if (!fs.existsSync(index)) return;
      fs.copyFileSync(index, path.join(outDir, "404.html"));
      const template = fs.readFileSync(index, "utf8");
      for (const meta of routeMetas()) {
        const url = `${SITE_ORIGIN}${meta.route}/`;
        const title = escapeHtml(meta.title);
        const description = escapeHtml(meta.description.slice(0, 160));
        const html = template
          .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
          .replace(/(<meta name="description" content=")[^"]*(")/, `$1${description}$2`)
          .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
          .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${title}$2`)
          .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${description}$2`)
          .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
          .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${title}$2`)
          .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${description}$2`);
        const dir = path.join(outDir, meta.route);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, "index.html"), html);
      }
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
