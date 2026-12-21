// 富文本正文的清洗与兼容工具。
// 后台编辑器产出 HTML 存入 news.body；前台渲染前一律过白名单清洗，
// 只保留基本排版标签与安全属性，其余标签展开、危险标签连内容一起丢弃。
// 不引 DOMPurify：白名单很小，自写解析器足够且不增加 bundle。

const ALLOWED = new Set([
  "p", "h2", "h3", "strong", "em", "u", "s", "span",
  "ul", "ol", "li", "blockquote", "hr", "a", "img", "br",
]);

// 字号 / 段落样式白名单：编辑器档位与清洗器共用同一份定义，
// style 只保留下列属性与精确档位值，其余（任意数值、url() 等）一律剥除。
export const FONT_SIZE_OPTIONS = [
  { label: "小", value: "14px" },
  { label: "标准", value: "16px" },
  { label: "大", value: "18px" },
  { label: "特大", value: "22px" },
] as const;
export const LINE_HEIGHT_OPTIONS = [
  { label: "紧凑", value: "1.6" },
  { label: "标准", value: "2" },
  { label: "宽松", value: "2.5" },
] as const;
export const PARAGRAPH_GAP_OPTIONS = [
  { label: "无", value: "0px" },
  { label: "标准", value: "18px" },
  { label: "大", value: "36px" },
] as const;
export const TEXT_ALIGN_VALUES = ["left", "center", "right", "justify"] as const;
export const TEXT_INDENT_VALUE = "2em";

const FONT_SIZES = new Set<string>(FONT_SIZE_OPTIONS.map((o) => o.value));
const LINE_HEIGHTS = new Set<string>(LINE_HEIGHT_OPTIONS.map((o) => o.value));
const PARAGRAPH_GAPS = new Set<string>(PARAGRAPH_GAP_OPTIONS.map((o) => o.value));
const TEXT_ALIGNS = new Set<string>(TEXT_ALIGN_VALUES);
const PARAGRAPH_TAGS = new Set(["p", "h2", "h3", "li", "blockquote"]);
// 连内容一起丢弃的标签
const DROP_CONTENT = new Set([
  "script", "style", "iframe", "object", "embed", "form", "textarea",
  "title", "head", "svg", "math", "template", "noscript", "select",
  "button", "input", "link", "meta", "base", "frame", "frameset",
]);
// 旧编辑器 / Word 粘贴常见的等价标签映射
const TAG_ALIAS: Record<string, string> = {
  b: "strong", i: "em", strike: "s", del: "s", h1: "h2",
  h4: "h3", h5: "h3", h6: "h3",
};
const VOID = new Set(["hr", "img", "br"]);
const BLOCK = new Set(["p", "h2", "h3", "ul", "ol", "li", "blockquote", "hr"]);

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–",
  ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const code = parseInt(body.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    if (body.startsWith("#")) {
      const code = parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[body] ?? whole;
  });
}

/** 判断正文是否为 HTML（新格式）；纯文本（旧格式）返回 false。 */
export function isHtmlBody(value: string): boolean {
  return /<\/?(p|h2|h3|ul|ol|li|blockquote|hr|img|strong|em|u|s|span|a|br)[\s/>]/i.test(value);
}

/** 旧纯文本正文转 HTML 段落：空行分段，单换行变 <br>。 */
export function plainTextToHtml(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** 任意正文（HTML 或纯文本）统一成可进编辑器 / 可渲染的已清洗 HTML。 */
export function bodyToHtml(value: string): string {
  if (!value?.trim()) return "";
  return isHtmlBody(value) ? sanitizeHtml(value) : plainTextToHtml(value);
}

function parseAttributes(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    const name = match[1].toLowerCase();
    attrs[name] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "");
  }
  return attrs;
}

/** 链接只允许 http/https/mailto/tel 与站内相对路径；其余（含 javascript:）丢弃 href。 */
function safeHref(href: string): string | null {
  const value = href.trim();
  if (!value) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
  if (/^(\/|#|\.\/|\.\.\/)/.test(value) && !value.startsWith("//")) return value;
  return null;
}

/** 图片只允许 https 与站内相对路径。 */
function safeImageSrc(src: string): string | null {
  const value = src.trim();
  if (/^https:\/\//i.test(value)) return value;
  if (/^\/(?!\/)/.test(value)) return value;
  return null;
}

/** 解析 style 属性，只保留白名单属性与档位值，返回规范化 style 字符串（可能为空）。 */
function safeStyle(tag: string, style: string, alignAttr = ""): string {
  const declarations = new Map<string, string>();
  for (const part of style.split(";")) {
    const colon = part.indexOf(":");
    if (colon === -1) continue;
    const property = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).trim().toLowerCase().replace(/\s*!important$/, "");
    if (property && value) declarations.set(property, value);
  }
  const kept: string[] = [];
  if (tag === "span") {
    const fontSize = declarations.get("font-size");
    if (fontSize && FONT_SIZES.has(fontSize)) kept.push(`font-size:${fontSize}`);
    return kept.join(";");
  }
  if (!PARAGRAPH_TAGS.has(tag)) return "";
  const align = declarations.get("text-align") ?? alignAttr.trim().toLowerCase();
  if (TEXT_ALIGNS.has(align)) kept.push(`text-align:${align}`);
  if (declarations.get("text-indent") === TEXT_INDENT_VALUE) {
    kept.push(`text-indent:${TEXT_INDENT_VALUE}`);
  }
  const lineHeight = declarations.get("line-height");
  if (lineHeight && LINE_HEIGHTS.has(lineHeight)) kept.push(`line-height:${lineHeight}`);
  const marginBottom = declarations.get("margin-bottom");
  if (marginBottom && PARAGRAPH_GAPS.has(marginBottom)) {
    kept.push(`margin-bottom:${marginBottom}`);
  }
  return kept.join(";");
}

export function sanitizeHtml(html: string): string {
  if (!html) return "";
  // 去掉注释与 Word 条件注释
  const source = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?[a-zA-Z]+:[a-zA-Z]+[^<>]*>/g, "");
  const tokenPattern = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^<>]*?)?)(\/?)>|([^<]+)|</g;
  let output = "";
  // emitted=false 表示标签被展开（未输出），仅占位以便正确配对关闭标签，
  // 避免展开的内层 span 的 </span> 误关外层字号 span。
  const stack: { tag: string; emitted: boolean }[] = [];
  let dropping: string | null = null;
  let match: RegExpExecArray | null;

  const closeThrough = (tag: string) => {
    let index = -1;
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      if (stack[i].tag === tag) { index = i; break; }
    }
    if (index === -1) return;
    while (stack.length > index) {
      const entry = stack.pop()!;
      if (entry.emitted) output += `</${entry.tag}>`;
    }
  };

  while ((match = tokenPattern.exec(source)) !== null) {
    const [, closingSlash, rawTag, rawAttrs, , text] = match;
    if (text !== undefined || match[0] === "<") {
      if (!dropping) output += escapeHtml(decodeEntities(text ?? "<").replace(/\u200b/g, ""));
      continue;
    }
    const tag = TAG_ALIAS[rawTag.toLowerCase()] ?? rawTag.toLowerCase();

    if (dropping) {
      if (closingSlash && rawTag.toLowerCase() === dropping) dropping = null;
      continue;
    }
    if (DROP_CONTENT.has(rawTag.toLowerCase())) {
      if (!closingSlash && !VOID.has(rawTag.toLowerCase())) dropping = rawTag.toLowerCase();
      continue;
    }
    if (!ALLOWED.has(tag)) {
      // 未知标签展开，只保留其文本内容；占位入栈以配对关闭标签
      if (closingSlash) closeThrough(tag);
      else if (!VOID.has(tag)) stack.push({ tag, emitted: false });
      continue;
    }

    if (closingSlash) {
      if (!VOID.has(tag)) closeThrough(tag);
      continue;
    }

    // 块级标签开始前，先关掉未闭合的段落 / 列表项，避免嵌套错乱
    if (BLOCK.has(tag)) {
      if (stack[stack.length - 1]?.tag === "p") closeThrough("p");
      if (tag === "li" && stack[stack.length - 1]?.tag === "li") closeThrough("li");
    }

    if (tag === "a") {
      const href = safeHref(parseAttributes(rawAttrs ?? "").href ?? "");
      if (!href) { stack.push({ tag: "a", emitted: false }); continue; } // 无安全链接时展开为纯文本
      const external = /^https?:\/\//i.test(href);
      output += `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>`;
      stack.push({ tag: "a", emitted: true });
      continue;
    }
    if (tag === "img") {
      const attrs = parseAttributes(rawAttrs ?? "");
      const src = safeImageSrc(attrs.src ?? "");
      if (!src) continue;
      const alt = (attrs.alt ?? "").slice(0, 200);
      output += `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy">`;
      continue;
    }
    if (VOID.has(tag)) {
      output += `<${tag}>`;
      continue;
    }
    const attrs = parseAttributes(rawAttrs ?? "");
    const style = safeStyle(tag, attrs.style ?? "", attrs.align ?? "");
    if (tag === "span" && !style) {
      stack.push({ tag, emitted: false }); // 无白名单字号的 span 展开为纯文本
      continue;
    }
    output += style ? `<${tag} style="${style}">` : `<${tag}>`;
    stack.push({ tag, emitted: true });
  }
  while (stack.length) {
    const entry = stack.pop()!;
    if (entry.emitted) output += `</${entry.tag}>`;
  }
  return output.trim();
}

/** 提取纯文本（必填校验、字数统计用）。 */
export function htmlToPlainText(html: string): string {
  if (!html) return "";
  if (!isHtmlBody(html)) return html.trim();
  return decodeEntities(
    sanitizeHtml(html)
      .replace(/<(br|hr)>/g, "\n")
      .replace(/<\/(p|h2|h3|li|blockquote)>/g, "\n")
      .replace(/<[^>]+>/g, ""),
  ).replace(/\n{3,}/g, "\n\n").trim();
}
