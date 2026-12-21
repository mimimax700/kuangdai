export type ProductRouteData = { slug?: string; english?: string; name?: string };

export function productSlug(item: ProductRouteData, index: number) {
  if (item.slug) return item.slug;
  const name = item.name || "";
  if (name.includes("钢丝绳芯")) return "steel-cord-belt";
  if (name.includes("耐热耐候")) return "heat-weather-resistant";
  if (name.includes("阻燃耐磨")) return "flame-retardant";
  const englishSlug = (item.english || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (englishSlug) return englishSlug;
  return `product-${index + 1}`;
}
