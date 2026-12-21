import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchSiteContent } from "@/lib/api";
import { getDefaultSiteContent, type SiteContent } from "@/data/siteContent";
import { useLanguage } from "@/i18n";

// 按当前语言读取内容：中文读 id='main'，英文读 id='en'；首屏用对应语言快照，避免闪中文。
export function useSiteContent() {
  const { language } = useLanguage();
  const fallback = getDefaultSiteContent(language);
  const query = useQuery({
    queryKey: ["siteContent", language],
    queryFn: () => fetchSiteContent(language),
  });
  const site = (query.data as SiteContent | null | undefined) ?? fallback;
  const seoTitle = site.company?.seoTitle;
  const seoDescription = site.company?.seoDescription;
  useEffect(() => {
    if (seoTitle) document.title = seoTitle;
    if (seoDescription) document.querySelector('meta[name="description"]')?.setAttribute("content", seoDescription);
  }, [seoTitle, seoDescription]);
  return { site, fallback, language, isLoading: query.isLoading };
}
