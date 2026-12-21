// 「资质与专利」三个栏目：企业资质 / 产品检测报告 / 质量体系认证证书。
// 每条 credential 用 category 字段归类（存 slug，中英内容共用同一 slug）；
// 旧数据无 category 或值不合法时，按标题/类型关键词自动归类兜底。

export type CredentialCategorySlug = "company" | "test-reports" | "quality-system";

export type CredentialCategory = {
  slug: CredentialCategorySlug;
  /** 中文栏目名（英文模式经 i18n 字典翻译） */
  title: string;
  eyebrow: string;
  description: string;
};

export const CREDENTIAL_CATEGORIES: CredentialCategory[] = [
  {
    slug: "company",
    title: "企业资质",
    eyebrow: "COMPANY QUALIFICATIONS",
    description: "企业主体资质与经营许可等证书资料，经核实后公开。",
  },
  {
    slug: "test-reports",
    title: "产品检测报告",
    eyebrow: "PRODUCT TEST REPORTS",
    description: "输送带产品性能检测与检验报告资料。",
  },
  {
    slug: "quality-system",
    title: "质量体系认证证书",
    eyebrow: "QUALITY SYSTEM CERTIFICATES",
    description: "质量管理体系等体系认证证书资料。",
  },
];

export function credentialCategoryBySlug(slug: string | undefined): CredentialCategory | undefined {
  return CREDENTIAL_CATEGORIES.find((category) => category.slug === slug);
}

type CredentialLike = { title?: string; type?: string; category?: string };

export function credentialCategory(item: CredentialLike): CredentialCategorySlug {
  if (item.category && credentialCategoryBySlug(item.category)) return item.category as CredentialCategorySlug;
  const text = `${item.title ?? ""} ${item.type ?? ""}`.toLowerCase();
  if (/质量|体系认证|quality/.test(text)) return "quality-system";
  if (/检测|检验|test report|testing/.test(text)) return "test-reports";
  return "company";
}

export function groupCredentials<T extends CredentialLike>(items: T[]): Record<CredentialCategorySlug, T[]> {
  const groups: Record<CredentialCategorySlug, T[]> = { company: [], "test-reports": [], "quality-system": [] };
  for (const item of items) groups[credentialCategory(item)].push(item);
  return groups;
}
