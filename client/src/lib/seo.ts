export type ArticleSeoSource = {
  title: string;
  excerpt: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
};

export type ResolvedSeo = { title: string; description: string; keywords: string };

// 文章 SEO：填写了用填写值，留空回退文章标题/摘要；关键词无则为空（不输出空标签）。
export function resolveArticleSeo(article: ArticleSeoSource): ResolvedSeo {
  return {
    title: article.seoTitle?.trim() || article.title,
    description: article.seoDescription?.trim() || article.excerpt,
    keywords: article.seoKeywords?.trim() ?? "",
  };
}

export function setMetaContent(name: string, content: string, doc: Document = document) {
  let meta = doc.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!content) {
    meta?.remove();
    return;
  }
  if (!meta) {
    meta = doc.createElement("meta");
    meta.setAttribute("name", name);
    doc.head.appendChild(meta);
  }
  meta.setAttribute("content", content);
}

export function applySeo(seo: ResolvedSeo, doc: Document = document) {
  if (seo.title) doc.title = seo.title;
  setMetaContent("description", seo.description, doc);
  setMetaContent("keywords", seo.keywords, doc);
}
