import { adminSaveContent, fetchSiteContent, SUPABASE_URL } from "@/lib/api";
import { defaultSiteContentEn, type NewsItem, type ProductItem, type SiteContent } from "@/data/siteContent";

export type TranslatableArticle = Pick<
  NewsItem,
  "title" | "category" | "excerpt" | "body" | "seoTitle" | "seoDescription" | "seoKeywords"
>;

export class TranslateSyncError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const AUTO_TRANSLATE_KEY = "kuangdai-auto-translate-news";

export function loadAutoTranslate(): boolean {
  try {
    return localStorage.getItem(AUTO_TRANSLATE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function storeAutoTranslate(enabled: boolean) {
  try {
    localStorage.setItem(AUTO_TRANSLATE_KEY, enabled ? "on" : "off");
  } catch {
    /* 隐私模式下忽略 */
  }
}

export function pickTranslatable(article: NewsItem): Required<TranslatableArticle> {
  return {
    title: article.title ?? "",
    category: article.category ?? "",
    excerpt: article.excerpt ?? "",
    body: article.body ?? "",
    seoTitle: article.seoTitle ?? "",
    seoDescription: article.seoDescription ?? "",
    seoKeywords: article.seoKeywords ?? "",
  };
}

export function hasHan(text: string): boolean {
  return /[\u4e00-\u9fff]/.test(text);
}

/** 把翻译结果合并进英文资讯列表：同 slug 更新（保留位置），新文章插入中文对应位置。 */
export function mergeTranslatedNews(
  enNews: NewsItem[],
  zhArticle: NewsItem,
  translated: Required<TranslatableArticle>,
  zhIndex: number,
): NewsItem[] {
  const merged: NewsItem = {
    slug: zhArticle.slug,
    date: zhArticle.date,
    image: zhArticle.image,
    video: zhArticle.video,
    ...translated,
  };
  const existing = enNews.findIndex((item) => item.slug === zhArticle.slug);
  if (existing >= 0) {
    const next = [...enNews];
    next[existing] = merged;
    return next;
  }
  const next = [...enNews];
  next.splice(Math.max(0, Math.min(zhIndex, next.length)), 0, merged);
  return next;
}

type FetchLike = typeof fetch;

export async function requestTranslation(
  token: string,
  article: NewsItem,
  fetchImpl: FetchLike = fetch,
): Promise<Required<TranslatableArticle>> {
  let response: Response;
  try {
    response = await fetchImpl(`${SUPABASE_URL}/functions/v1/kuangdai-translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, article: pickTranslatable(article) }),
    });
  } catch {
    throw new TranslateSyncError("network", "翻译服务连不上，请检查网络后重试");
  }
  const data = (await response.json().catch(() => null)) as
    | { ok?: boolean; article?: Required<TranslatableArticle>; code?: string; message?: string }
    | null;
  if (!response.ok || !data?.article) {
    throw new TranslateSyncError(
      data?.code ?? "translate_failed",
      data?.message || `翻译失败（${response.status}），请稍后重试`,
    );
  }
  const translated = data.article;
  for (const field of ["title", "category", "excerpt", "body", "seoTitle", "seoDescription", "seoKeywords"] as const) {
    if (typeof translated[field] !== "string" || hasHan(translated[field])) {
      throw new TranslateSyncError("translate_failed", "翻译结果不完整或仍含中文，请重试");
    }
  }
  return translated;
}

/**
 * 中文文章 → 翻译 → 写入英文版。先翻译成功、再读英文内容合并写入；
 * 任一步失败都抛错且不写英文行，中文保存不受影响。
 */
export async function syncArticleToEnglish(
  token: string,
  zhArticle: NewsItem,
  zhIndex: number,
  deps: {
    translate?: typeof requestTranslation;
    fetchEn?: () => Promise<SiteContent | null>;
    saveEn?: (content: SiteContent) => Promise<void>;
  } = {},
): Promise<void> {
  const translate = deps.translate ?? requestTranslation;
  const translated = await translate(token, zhArticle);
  const fetchEn = deps.fetchEn ?? (() => fetchSiteContent("en"));
  const raw = await fetchEn();
  const enContent: SiteContent = {
    ...defaultSiteContentEn,
    ...(raw ?? {}),
    company: { ...defaultSiteContentEn.company, ...raw?.company },
    homepage: { ...defaultSiteContentEn.homepage, ...raw?.homepage },
    factory: { ...defaultSiteContentEn.factory, ...raw?.factory },
    pages: { ...defaultSiteContentEn.pages, ...raw?.pages },
  } as SiteContent;
  const next: SiteContent = {
    ...enContent,
    news: mergeTranslatedNews(enContent.news ?? [], zhArticle, translated, zhIndex),
  };
  const saveEn = deps.saveEn ?? ((content: SiteContent) => adminSaveContent(token, content, "en"));
  await saveEn(next);
}

/** 中文产品 → 翻译 → 写入英文版（复用资讯翻译接口的字段映射）。 */
export async function syncProductToEnglish(
  token: string,
  zhProduct: ProductItem,
  zhIndex: number,
  deps: {
    translate?: typeof requestTranslation;
    fetchEn?: () => Promise<SiteContent | null>;
    saveEn?: (content: SiteContent) => Promise<void>;
  } = {},
): Promise<void> {
  const translate = deps.translate ?? requestTranslation;
  const translated = await translate(token, {
    slug: zhProduct.slug, date: "", image: zhProduct.image, video: zhProduct.video,
    title: zhProduct.name, category: zhProduct.tag, excerpt: zhProduct.spec,
    body: zhProduct.description, seoTitle: zhProduct.english || zhProduct.name,
    seoDescription: "", seoKeywords: "",
  } as NewsItem);
  const fetchEn = deps.fetchEn ?? (() => fetchSiteContent("en"));
  const raw = await fetchEn();
  const enContent: SiteContent = {
    ...defaultSiteContentEn, ...(raw ?? {}),
    company: { ...defaultSiteContentEn.company, ...raw?.company },
    homepage: { ...defaultSiteContentEn.homepage, ...raw?.homepage },
    factory: { ...defaultSiteContentEn.factory, ...raw?.factory },
    pages: { ...defaultSiteContentEn.pages, ...raw?.pages },
  } as SiteContent;
  const merged: ProductItem = {
    slug: zhProduct.slug, name: translated.title, tag: translated.category,
    spec: translated.excerpt, description: translated.body,
    english: (translated.seoTitle || translated.title).toUpperCase(),
    image: zhProduct.image, video: zhProduct.video ?? "",
  };
  const enProducts = [...(enContent.products ?? [])];
  const existing = enProducts.findIndex((item) => item.slug === zhProduct.slug);
  if (existing >= 0) enProducts[existing] = merged;
  else enProducts.splice(Math.max(0, Math.min(zhIndex, enProducts.length)), 0, merged);
  const saveEn = deps.saveEn ?? ((content: SiteContent) => adminSaveContent(token, content, "en"));
  await saveEn({ ...enContent, products: enProducts });
}
