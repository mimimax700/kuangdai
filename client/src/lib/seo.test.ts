import { describe, expect, it } from "vitest";
import { applySeo, resolveArticleSeo } from "./seo";
import seedContent from "@/data/seedContent.json";
import seedContentEn from "@/data/seedContentEn.json";

describe("article SEO", () => {
  it("falls back to article title and excerpt when SEO fields are empty", () => {
    expect(resolveArticleSeo({
      title: "文章标题", excerpt: "文章摘要",
      seoTitle: "", seoDescription: "  ", seoKeywords: "",
    })).toEqual({ title: "文章标题", description: "文章摘要", keywords: "" });
  });

  it("uses filled SEO fields and trims whitespace", () => {
    expect(resolveArticleSeo({
      title: "文章标题", excerpt: "文章摘要",
      seoTitle: " SEO标题 ", seoDescription: " SEO描述 ", seoKeywords: " 矿用输送带，阻燃输送带 ",
    })).toEqual({ title: "SEO标题", description: "SEO描述", keywords: "矿用输送带，阻燃输送带" });
  });

  it("applies title/meta and removes keywords meta when empty", () => {
    const metas = new Map<string, { content: string; remove: () => void; setAttribute: (k: string, v: string) => void }>();
    const doc = {
      title: "",
      head: { appendChild: (el: { name: string }) => metas.set(el.name, el as never) },
      createElement: () => {
        const el = {
          name: "", content: "",
          setAttribute(k: string, v: string) { if (k === "name") el.name = v; if (k === "content") el.content = v; },
          remove() { metas.delete(el.name); },
        };
        return el;
      },
      querySelector: (sel: string) => metas.get(sel.match(/name="([^"]+)"/)?.[1] ?? "") ?? null,
    } as unknown as Document;
    applySeo({ title: "T", description: "D", keywords: "K1，K2" }, doc);
    expect(doc.title).toBe("T");
    expect(metas.get("description")?.content).toBe("D");
    expect(metas.get("keywords")?.content).toBe("K1，K2");
    applySeo({ title: "Site", description: "SiteDesc", keywords: "" }, doc);
    expect(doc.title).toBe("Site");
    expect(metas.get("description")?.content).toBe("SiteDesc");
    expect(metas.has("keywords")).toBe(false);
  });

  it("seed news items carry SEO fields in both languages", () => {
    for (const seed of [seedContent, seedContentEn]) {
      expect(seed.news).toHaveLength(11);
      for (const item of seed.news) {
        expect(item).toHaveProperty("seoTitle");
        expect(item).toHaveProperty("seoDescription");
        expect(item).toHaveProperty("seoKeywords");
      }
    }
  });
});
