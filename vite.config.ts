import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

// GitHub Pages 没有 SPA 回退：把 index.html 复制为 404.html，
// 深链接刷新时 Pages 返回 404.html（即应用本体），前端路由再接管。
function spaFallbackPlugin(): Plugin {
  return {
    name: "spa-404-fallback",
    closeBundle() {
      const outDir = path.resolve(import.meta.dirname, "dist");
      const index = path.join(outDir, "index.html");
      if (fs.existsSync(index)) fs.copyFileSync(index, path.join(outDir, "404.html"));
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
