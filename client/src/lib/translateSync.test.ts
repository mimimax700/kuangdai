import { describe, expect, it, vi } from "vitest";
import type { NewsItem, SiteContent } from "@/data/siteContent";
import { defaultSiteContentEn } from "@/data/siteContent";
import {
  mergeTranslatedNews,
  requestTranslation,
  syncArticleToEnglish,
  TranslateSyncError,
} from "./translateSync";

const zhArticle: NewsItem = {
  slug: "article-new",
  category: "行业动态",
  date: "2026-12-21",
  title: "阻燃输送带新品",
  excerpt: "摘要",
  body: '<p style="text-indent:2em">正文<img src="https://example.com/a.webp"></p>',
  image: "https://example.com/cover.webp",
  video: "",
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "阻燃输送带",
};

const translated = {
  title: "New Flame-Retardant Belt",
  category: "Industry News",
  excerpt: "Summary",
  body: '<p style="text-indent:2em">Body<img src="https://example.com/a.webp"></p>',
  seoTitle: "",
  seoDescription: "",
  seoKeywords: "flame-retardant conveyor belt",
};

const enOld: NewsItem = {
  slug: "article-old",
  category: "Industry News",
  date: "2026-12-20",
  title: "Old",
  excerpt: "Old summary",
  body: "<p>Old body</p>",
  image: "https://example.com/old.webp",
};

describe("mergeTranslatedNews", () => {
  it("inserts a new article at the Chinese position, preserving media/date/slug", () => {
    const next = mergeTranslatedNews([enOld], zhArticle, translated, 0);
    expect(next.map((n) => n.slug)).toEqual(["article-new", "article-old"]);
    expect(next[0].image).toBe(zhArticle.image);
    expect(next[0].date).toBe("2026-12-21");
    expect(next[0].body).toContain('src="https://example.com/a.webp"');
    expect(next[0].body).toContain('style="text-indent:2em"');
  });

  it("updates an existing article in place", () => {
    const existing = { ...enOld, slug: "article-new", title: "Manual edit" };
    const next = mergeTranslatedNews([enOld, existing], zhArticle, translated, 0);
    expect(next.map((n) => n.slug)).toEqual(["article-old", "article-new"]);
    expect(next[1].title).toBe("New Flame-Retardant Belt");
  });
});

describe("requestTranslation", () => {
  it("returns translated fields on success", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true, article: translated }), { status: 200 }),
    ) as unknown as typeof fetch;
    await expect(requestTranslation("a".repeat(64), zhArticle, fetchImpl)).resolves.toEqual(translated);
  });

  it("maps not_configured so the UI can degrade gracefully", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ code: "not_configured", message: "还没配置密钥" }), { status: 503 }),
    ) as unknown as typeof fetch;
    const error = await requestTranslation("a".repeat(64), zhArticle, fetchImpl).catch((e) => e);
    expect(error).toBeInstanceOf(TranslateSyncError);
    expect((error as TranslateSyncError).code).toBe("not_configured");
  });

  it("rejects results still containing Chinese", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true, article: { ...translated, title: "仍有中文" } }), { status: 200 }),
    ) as unknown as typeof fetch;
    await expect(requestTranslation("a".repeat(64), zhArticle, fetchImpl)).rejects.toThrow(/仍含中文/);
  });
});

describe("syncArticleToEnglish", () => {
  it("translates first, then writes merged English content", async () => {
    const saved: SiteContent[] = [];
    await syncArticleToEnglish("a".repeat(64), zhArticle, 0, {
      translate: async () => translated,
      fetchEn: async () => ({ ...defaultSiteContentEn, news: [enOld] }),
      saveEn: async (content) => { saved.push(content); },
    });
    expect(saved).toHaveLength(1);
    expect(saved[0].news.map((n) => n.slug)).toEqual(["article-new", "article-old"]);
    expect(saved[0].company).toEqual(defaultSiteContentEn.company);
  });

  it("does not write English content when translation fails", async () => {
    const saveEn = vi.fn(async () => undefined);
    await expect(
      syncArticleToEnglish("a".repeat(64), zhArticle, 0, {
        translate: async () => { throw new TranslateSyncError("not_configured", "还没配置密钥"); },
        fetchEn: async () => ({ ...defaultSiteContentEn, news: [enOld] }),
        saveEn,
      }),
    ).rejects.toThrow(/还没配置密钥/);
    expect(saveEn).not.toHaveBeenCalled();
  });
});
