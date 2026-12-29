import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router } from "wouter";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import seedContent from "./data/seedContent.json";
import seedContentEn from "./data/seedContentEn.json";

// 逐页 SSR 渲染审计：英文模式零汉字残留、无 undefined/NaN、标题非空、图片 src 非空；
// 中文模式回归渲染不崩。内容用首屏种子快照（与线上 DB 一致），fetch 打桩避免真实请求。
const productSlugs = seedContent.products.map((p) => p.slug);
const newsSlugs = seedContent.news.map((n) => n.slug);
const routes = [
  "/", "/products",
  ...productSlugs.map((s) => `/products/${s}`),
  "/applications/mining-conveyor",
  "/cases", "/services", "/news",
  ...newsSlugs.map((s) => `/news/${s}`),
  "/credentials", "/credentials/company", "/credentials/test-reports", "/credentials/quality-system", "/factory", "/about", "/contact",
  "/404", "/no-such-page", "/admin",
];

function renderRoute(path: string, language: "zh" | "en") {
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => (key === "site-language" ? language : null),
      setItem: () => undefined,
    },
    location: { hash: "", pathname: path },
    history: { replaceState: () => undefined },
  });
  vi.stubGlobal("fetch", () => Promise.reject(new Error("offline in test")));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const hook = () => [path, () => undefined] as [string, (to: string) => void];
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <Router hook={hook}>
          <App />
        </Router>
      </QueryClientProvider>,
    );
    return { html, errors: consoleError.mock.calls.flat().map(String).join("\n") };
  } finally {
    consoleError.mockRestore();
  }
}

afterEach(() => vi.unstubAllGlobals());

describe("all routes render in English without errors or Chinese residue", () => {
  for (const path of routes) {
    it(`EN ${path}`, () => {
      const { html } = renderRoute(path, "en");
      expect(html, "error boundary shown").not.toContain("data-error-boundary");
      expect(html).not.toMatch(/undefined|NaN|\[object Object\]/);
      if (path !== "/admin") { // 后台为内部工具，保持中文
        const han = html.match(/[\u4e00-\u9fff]+/g);
        expect(han, `Chinese residue on ${path}: ${han?.slice(0, 10).join(" ")}`).toBeNull();
      }
      if (path !== "/admin") {
        const h1 = html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]?.replace(/<[^>]+>/g, "").trim();
        expect(h1, `empty h1 on ${path}`).toBeTruthy();
      }
      for (const img of html.matchAll(/<img[^>]*>/g)) {
        expect(img[0], `img without src on ${path}`).toMatch(/src="(https?:\/\/[^"]+|\/[^"]+)"/);
      }
    });
  }
});

describe("all routes render in Chinese without errors", () => {
  for (const path of routes) {
    it(`ZH ${path}`, () => {
      const { html } = renderRoute(path, "zh");
      expect(html, "error boundary shown").not.toContain("data-error-boundary");
      expect(html).not.toMatch(/undefined|NaN|\[object Object\]/);
    });
  }
});

describe("English content structure matches Chinese", () => {
  it("same sections, counts and slugs", () => {
    expect(Object.keys(seedContentEn).sort()).toEqual(Object.keys(seedContent).sort());
    expect(seedContentEn.products.map((p) => p.slug)).toEqual(productSlugs);
    expect(seedContentEn.news.map((n) => n.slug)).toEqual(newsSlugs);
    expect(seedContentEn.services).toHaveLength(seedContent.services.length);
    expect(seedContentEn.cases).toHaveLength(seedContent.cases.length);
    expect(seedContentEn.credentials).toHaveLength(seedContent.credentials.length);
    expect(Object.keys(seedContentEn.factory).sort()).toEqual(Object.keys(seedContent.factory).sort());
    expect(Object.keys(seedContentEn.company).sort()).toEqual(Object.keys(seedContent.company).sort());
  });
});

describe("internal links point at real routes", () => {
  it("every href rendered on English pages resolves", () => {
    const valid = new Set([
      "/", "/products", "/cases", "/services", "/news", "/credentials", "/credentials/company", "/credentials/test-reports", "/credentials/quality-system",
      "/factory", "/about", "/contact", "/applications/mining-conveyor", "/logo-en.svg",
      ...productSlugs.map((s) => `/products/${s}`),
      ...newsSlugs.map((s) => `/news/${s}`),
      ...productSlugs.map((s) => `/en/products/${s}`),
      ...newsSlugs.map((s) => `/en/news/${s}`),
    ]);
    const dead = new Set<string>();
    for (const path of routes.filter((r) => r !== "/admin")) {
      const { html } = renderRoute(path, "en");
      for (const m of html.matchAll(/href="([^"]+)"/g)) {
        const href = m[1].split("#")[0];
        if (href.startsWith("/") && href && !/\.(webp|svg|png|jpe?g)$/.test(href) && !valid.has(href)) dead.add(`${path} -> ${href}`);
      }
    }
    expect([...dead]).toEqual([]);
  });
});
