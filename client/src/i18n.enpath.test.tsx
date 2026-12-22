import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

// 回归：用户本地存了中文偏好（site-language=zh）时打开 /en/，
// 页面必须仍然是英文——URL 优先于本地偏好。直接模拟浏览器地址栏。
function renderAt(pathname: string, stored: string | null) {
  const location = { hash: "", pathname, search: "", href: `https://kuangdai.duckdns.org${pathname}` };
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => (key === "site-language" ? stored : null),
      setItem: () => undefined,
    },
    location,
    history: { replaceState: () => undefined, pushState: () => undefined, state: null },
    navigator: { language: "zh-CN" },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal("location", location);
  vi.stubGlobal("history", { replaceState: () => undefined, pushState: () => undefined, state: null });
  vi.stubGlobal("addEventListener", () => undefined);
  vi.stubGlobal("removeEventListener", () => undefined);
  vi.stubGlobal("fetch", () => Promise.reject(new Error("offline in test")));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
  try {
    return renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>,
    );
  } finally {
    consoleError.mockRestore();
  }
}

afterEach(() => vi.unstubAllGlobals());

describe("/en/ URL wins over stored Chinese preference", () => {
  it("renders English homepage at /en/ even when site-language=zh", () => {
    const html = renderAt("/en/", "zh");
    expect(html).toContain("Products");
    expect(html.match(/[\u4e00-\u9fff]+/g)).toBeNull();
  });

  it("renders English products page at /en/products/ even when site-language=zh", () => {
    const html = renderAt("/en/products/", "zh");
    expect(html.length).toBeGreaterThan(1000);
    expect(html.match(/[\u4e00-\u9fff]+/g)).toBeNull();
  });

  it("root / stays Chinese when site-language=zh", () => {
    const html = renderAt("/", "zh");
    expect(html).toContain("产品中心");
  });
});
