import { describe, expect, it } from "vitest";
import { CREDENTIAL_CATEGORIES, credentialCategory, credentialCategoryBySlug, groupCredentials } from "./credentials";

describe("credential categories", () => {
  it("defines the three sections in order", () => {
    expect(CREDENTIAL_CATEGORIES.map((c) => c.slug)).toEqual(["company", "test-reports", "quality-system"]);
    expect(CREDENTIAL_CATEGORIES.map((c) => c.title)).toEqual(["企业资质", "产品检测报告", "质量体系认证证书"]);
    expect(credentialCategoryBySlug("company")?.title).toBe("企业资质");
    expect(credentialCategoryBySlug("nope")).toBeUndefined();
    expect(credentialCategoryBySlug(undefined)).toBeUndefined();
  });

  it("uses the explicit category field when valid", () => {
    expect(credentialCategory({ title: "企业资质证书", category: "test-reports" })).toBe("test-reports");
    expect(credentialCategory({ title: "产品检测报告", category: "quality-system" })).toBe("quality-system");
  });

  it("falls back to title/type keywords for legacy data without category", () => {
    expect(credentialCategory({ title: "企业资质证书", type: "证书展示位" })).toBe("company");
    expect(credentialCategory({ title: "产品检测报告", type: "检测资料位" })).toBe("test-reports");
    expect(credentialCategory({ title: "质量体系认证证书", type: "知识产权展示位" })).toBe("quality-system");
    expect(credentialCategory({ title: "Company Certificate", type: "Certificate" })).toBe("company");
    expect(credentialCategory({ title: "Product Test Report", type: "Test Report" })).toBe("test-reports");
    expect(credentialCategory({ title: "Quality Management System Certificate", type: "Certification" })).toBe("quality-system");
    expect(credentialCategory({ title: "发明专利", type: "知识产权展示位" })).toBe("company");
    expect(credentialCategory({})).toBe("company");
    expect(credentialCategory({ title: "某证书", category: "bogus" })).toBe("company");
  });

  it("groups items into the three sections", () => {
    const groups = groupCredentials([
      { title: "企业资质证书" },
      { title: "企业资质证书", category: "company" },
      { title: "产品检测报告" },
      { title: "质量体系认证证书" },
    ]);
    expect(groups.company).toHaveLength(2);
    expect(groups["test-reports"]).toHaveLength(1);
    expect(groups["quality-system"]).toHaveLength(1);
  });
});
