import { describe, expect, it } from "vitest";
import seedContentEn from "./data/seedContentEn.json";
import seedContent from "./data/seedContent.json";
import { translateText } from "./i18n";

describe("English site content", () => {
  it("contains no Chinese characters", () => {
    const text = JSON.stringify(seedContentEn);
    expect(text.match(/[\u4e00-\u9fff]/g)).toBeNull();
  });

  it("keeps the full catalog", () => {
    expect(seedContentEn.products).toHaveLength(seedContent.products.length);
    expect(seedContentEn.news).toHaveLength(seedContent.news.length);
    expect(seedContentEn.company.name).toContain("Liangshan Shuipo");
  });
});

describe("UI dictionary", () => {
  it("translates navigation, forms and page chrome", () => {
    for (const zh of ["产品中心", "行业应用", "服务与资源", "关于我们", "联系业务",
      "提交咨询", "查看产品详情", "阅读文章", "返回首页", "正在加载…",
      "这个页面暂时不可用。", "生产现场照片", "联系业务团队"]) {
      expect(translateText(zh, "en")).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it("translates dynamic error messages", () => {
    expect(translateText("请求失败（500）", "en")).toBe("Request failed (500)");
  });
});
