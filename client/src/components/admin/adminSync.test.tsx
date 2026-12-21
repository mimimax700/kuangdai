import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import seedContent from "@/data/seedContent.json";
import seedContentEn from "@/data/seedContentEn.json";
import { BrandHomeModule } from "./BrandHomeModule";
import { PageTextModule } from "./PageTextModule";
import type { SiteContent } from "@/data/siteContent";

const zh = seedContent as unknown as SiteContent;
const en = seedContentEn as unknown as SiteContent;

// 后台与前台同步：每个前台区块都有对应内容字段，中英结构一致。
describe("admin/front content mapping", () => {
  it("homepage blocks exist in both languages with same structure", () => {
    expect(Object.keys(en.homepage).sort()).toEqual(Object.keys(zh.homepage).sort());
    expect(zh.homepage.trustItems).toHaveLength(3);
    expect(en.homepage.trustItems).toHaveLength(3);
    expect(zh.homepage.shortcuts.map((item) => item.href)).toEqual(en.homepage.shortcuts.map((item) => item.href));
    expect(zh.homepage.featuredCount).toBeGreaterThanOrEqual(1);
    expect(en.homepage.heroTitleLine1).not.toMatch(/[\u4e00-\u9fff]/);
  });

  it("every content page has editable title/intro in both languages", () => {
    expect(Object.keys(en.pages).sort()).toEqual(Object.keys(zh.pages).sort());
    for (const key of Object.keys(zh.pages) as (keyof SiteContent["pages"])[]) {
      expect(zh.pages[key].title, `zh ${key} title`).toBeTruthy();
      expect(en.pages[key].title, `en ${key} title`).toBeTruthy();
      expect(en.pages[key].title).not.toMatch(/[\u4e00-\u9fff]/);
    }
    expect(zh.pages.applications.cards.map((card) => card.href))
      .toEqual(en.pages.applications.cards.map((card) => card.href));
  });

  it("brand/SEO/footer fields exist in both languages; EN logo kept", () => {
    for (const seed of [zh, en]) {
      expect(seed.company.logoEn).toBe("/logo-en.svg");
      expect(seed.company.footerText).toBeTruthy();
      expect(seed.company.seoTitle).toBeTruthy();
      expect(seed.company.seoDescription).toBeTruthy();
    }
    expect(en.company.footerText).not.toMatch(/[\u4e00-\u9fff]/);
    // 英文产品标注图不能被中文图覆盖
    const enDiagrams = en.products.filter((product) => product.image.startsWith("/images-en/"));
    expect(enDiagrams.length).toBeGreaterThanOrEqual(6);
  });

  it("admin modules render every front-end block entry", () => {
    const brand = renderToStaticMarkup(
      <BrandHomeModule company={zh.company} homepage={zh.homepage} onSave={async () => undefined} saving={false} />,
    );
    for (const label of ["中文版 Logo", "英文版 Logo", "首页轮播照片", "首页主标题文案", "首页三项卖点", "核心产品与快速了解", "首页底部联系条", "一次上传多张"]) {
      expect(brand, label).toContain(label);
    }
    const pages = renderToStaticMarkup(
      <PageTextModule pages={zh.pages} onSave={async () => undefined} saving={false} />,
    );
    for (const label of ["产品中心页", "行业应用页", "客户案例页", "服务介绍页", "行业资讯页", "资质与专利页", "联系业务页", "入口卡片"]) {
      expect(pages, label).toContain(label);
    }
  });
});
