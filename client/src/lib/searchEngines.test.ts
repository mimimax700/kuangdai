import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../../..");

describe("中国搜索引擎收录预置", () => {
  it("IndexNow key 文件在 public 根目录且内容与文件名一致", () => {
    const files = fs.readdirSync(path.join(root, "client/public")).filter((f) => /^[a-f0-9]{32}\.txt$/.test(f));
    expect(files).toHaveLength(1);
    const key = files[0].replace(".txt", "");
    expect(fs.readFileSync(path.join(root, "client/public", files[0]), "utf8").trim()).toBe(key);
    expect(fs.readFileSync(path.join(root, "scripts/indexnow-push.mjs"), "utf8")).toContain(key);
  });

  it("站长验证配置含五家平台且值为空或非空字符串", () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(root, "seo-verification.json"), "utf8"));
    for (const k of ["baidu", "360", "sogou", "shenma", "bing"]) {
      expect(typeof cfg[k]).toBe("string");
    }
  });

  it("robots 允许国内蜘蛛并指向 sitemap", () => {
    const robots = fs.readFileSync(path.join(root, "client/public/robots.txt"), "utf8");
    for (const ua of ["Baiduspider", "Sogou web spider", "360Spider", "YisouSpider"]) {
      expect(robots).toContain(ua);
    }
    expect(robots).toContain("Sitemap: https://kuangdai.duckdns.org/sitemap.xml");
    expect(robots).toContain("Disallow: /admin");
  });
});
