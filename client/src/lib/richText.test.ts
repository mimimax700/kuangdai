import { describe, expect, it } from "vitest";
import {
  bodyToHtml, htmlToPlainText, isHtmlBody, plainTextToHtml, sanitizeHtml,
} from "./richText";
import seedContent from "../data/seedContent.json";
import seedContentEn from "../data/seedContentEn.json";

describe("sanitizeHtml", () => {
  it("keeps basic formatting", () => {
    const html = "<h2>标题</h2><p>正文<strong>加粗</strong><em>斜体</em><u>下划线</u><s>删除</s></p>"
      + "<ul><li>一</li><li>二</li></ul><ol><li>甲</li></ol><blockquote>引用</blockquote><hr>";
    expect(sanitizeHtml(html)).toBe(html);
  });

  it("removes scripts and event handlers", () => {
    const dirty = '<p onclick="alert(1)">你好</p><script>alert(2)</script>'
      + '<img src="https://example.com/a.jpg" onerror="alert(3)" alt="图">'
      + '<a href="javascript:alert(4)">点我</a><iframe src="https://evil.example"></iframe>';
    const clean = sanitizeHtml(dirty);
    expect(clean).not.toContain("script");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("iframe");
    expect(clean).toContain("<p>你好</p>");
    expect(clean).toContain('<img src="https://example.com/a.jpg" alt="图" loading="lazy">');
    expect(clean).toContain("点我");
  });

  it("drops unsafe image sources, keeps https and relative", () => {
    expect(sanitizeHtml('<img src="http://example.com/a.jpg">')).toBe("");
    expect(sanitizeHtml('<img src="data:image/png;base64,AAAA">')).toBe("");
    expect(sanitizeHtml('<img src="/local.jpg" alt="">')).toContain('src="/local.jpg"');
  });

  it("adds noopener to external links only", () => {
    expect(sanitizeHtml('<a href="https://example.com">外链</a>'))
      .toBe('<a href="https://example.com" target="_blank" rel="noopener noreferrer">外链</a>');
    expect(sanitizeHtml('<a href="/products">站内</a>')).toBe('<a href="/products">站内</a>');
    expect(sanitizeHtml('<a href="mailto:a@b.com">邮件</a>')).toBe('<a href="mailto:a@b.com">邮件</a>');
  });

  it("cleans Word paste: strips classes, styles and mso markup", () => {
    const word = '<p class="MsoNormal" style="margin:0"><span style="font-family:宋体">'
      + '<b>加粗</b>与<font color="red">红字</font></span><o:p></o:p></p>'
      + '<!--[if gte mso 9]><xml>junk</xml><![endif]-->';
    const clean = sanitizeHtml(word);
    expect(clean).toBe("<p><strong>加粗</strong>与红字</p>");
  });

  it("escapes text and balances unclosed tags", () => {
    expect(sanitizeHtml("<p>1 < 2 & 3 > 2")).toBe("<p>1 &lt; 2 &amp; 3 &gt; 2</p>");
    expect(sanitizeHtml("<p>第一段<p>第二段")).toBe("<p>第一段</p><p>第二段</p>");
    expect(sanitizeHtml("孤儿</p>文本")).toBe("孤儿文本");
  });

  it("does not double-encode entities from the editor", () => {
    expect(sanitizeHtml("<p>A &amp; B&nbsp;C</p>")).toBe("<p>A &amp; B C</p>");
  });
});

describe("font size and paragraph styles", () => {
  it("keeps whitelisted font-size spans, expands others", () => {
    expect(sanitizeHtml('<p><span style="font-size:18px">大字</span></p>'))
      .toBe('<p><span style="font-size:18px">大字</span></p>');
    for (const size of ["14px", "16px", "22px"]) {
      expect(sanitizeHtml(`<span style="font-size:${size}">字</span>`))
        .toBe(`<span style="font-size:${size}">字</span>`);
    }
    // 非档位字号、颜色、字体一律剥除，span 展开
    expect(sanitizeHtml('<span style="font-size:99px;color:red">字</span>')).toBe("字");
    expect(sanitizeHtml('<span style="font-size:1.5em">字</span>')).toBe("字");
    expect(sanitizeHtml('<span class="x" onclick="alert(1)">字</span>')).toBe("字");
  });

  it("keeps whitelisted paragraph styles in canonical order", () => {
    const html = '<p style="margin-bottom:36px;line-height:2.5;text-indent:2em;text-align:justify">段落</p>';
    expect(sanitizeHtml(html)).toBe(
      '<p style="text-align:justify;text-indent:2em;line-height:2.5;margin-bottom:36px">段落</p>');
    expect(sanitizeHtml('<h2 style="text-align:center">标题</h2>'))
      .toBe('<h2 style="text-align:center">标题</h2>');
    expect(sanitizeHtml('<li style="text-align:right">项</li>'))
      .toBe('<li style="text-align:right">项</li>');
    expect(sanitizeHtml('<blockquote style="line-height:1.6">引</blockquote>'))
      .toBe('<blockquote style="line-height:1.6">引</blockquote>');
    expect(sanitizeHtml('<p style="margin-bottom:0px">无段距</p>'))
      .toBe('<p style="margin-bottom:0px">无段距</p>');
  });

  it("strips illegal style values and dangerous declarations", () => {
    expect(sanitizeHtml('<p style="text-align:expression(alert(1))">x</p>')).toBe("<p>x</p>");
    expect(sanitizeHtml('<p style="text-indent:10em">x</p>')).toBe("<p>x</p>");
    expect(sanitizeHtml('<p style="line-height:99">x</p>')).toBe("<p>x</p>");
    expect(sanitizeHtml('<p style="margin-bottom:500px">x</p>')).toBe("<p>x</p>");
    expect(sanitizeHtml('<p style="background:url(javascript:alert(1));text-align:center">x</p>'))
      .toBe('<p style="text-align:center">x</p>');
    expect(sanitizeHtml('<p style="position:fixed;inset:0">x</p>')).toBe("<p>x</p>");
    // 段落样式不允许出现在行内标签上，字号不允许出现在段落上
    expect(sanitizeHtml('<strong style="text-align:center">x</strong>')).toBe("<strong>x</strong>");
    expect(sanitizeHtml('<p style="font-size:22px">x</p>')).toBe("<p>x</p>");
  });

  it("maps legacy align attribute and cleans pasted paragraph styles", () => {
    expect(sanitizeHtml('<p align="center">居中</p>'))
      .toBe('<p style="text-align:center">居中</p>');
    const word = '<p class="MsoNormal" style="text-indent:21pt;line-height:150%;margin-bottom:8pt">'
      + '<span style="font-size:12pt;font-family:宋体">正文</span></p>';
    // Word 的 pt/百分比数值不在白名单档位内，全部剥除
    expect(sanitizeHtml(word)).toBe("<p>正文</p>");
  });

  it("nested expanded span does not close the outer font-size span", () => {
    expect(sanitizeHtml('<p><span style="font-size:18px">甲<span style="color:red">乙</span>丙</span></p>'))
      .toBe('<p><span style="font-size:18px">甲乙丙</span></p>');
  });

  it("round-trips editor paragraph output and drops zero-width markers", () => {
    const editorHtml = '<p style="text-align:justify;text-indent:2em;line-height:2;margin-bottom:18px">'
      + '首段<span style="font-size:22px">重点</span></p>'
      + '<p style="text-align:center">居中段</p>';
    expect(sanitizeHtml(editorHtml)).toBe(editorHtml);
    expect(sanitizeHtml('<p><span style="font-size:18px">\u200b新字</span></p>'))
      .toBe('<p><span style="font-size:18px">新字</span></p>');
    expect(htmlToPlainText(editorHtml)).toBe("首段重点\n居中段");
  });
});

describe("plain text compatibility", () => {
  it("detects HTML vs plain text bodies", () => {
    expect(isHtmlBody("<p>正文</p>")).toBe(true);
    expect(isHtmlBody("纯文本正文\n\n第二段")).toBe(false);
    expect(isHtmlBody("价格 < 100 元")).toBe(false);
  });

  it("converts legacy plain text to paragraphs", () => {
    expect(plainTextToHtml("第一段\n续行\n\n第二段"))
      .toBe("<p>第一段<br>续行</p><p>第二段</p>");
    expect(plainTextToHtml("  ")).toBe("");
    expect(bodyToHtml("旧文章\n\n第二段")).toBe("<p>旧文章</p><p>第二段</p>");
    expect(bodyToHtml("<p>新文章</p>")).toBe("<p>新文章</p>");
  });

  it("all existing zh/en news bodies render as non-empty HTML", () => {
    for (const seed of [seedContent, seedContentEn]) {
      expect(seed.news.length).toBeGreaterThan(0);
      for (const article of seed.news) {
        const html = bodyToHtml(article.body ?? "");
        expect(html.length).toBeGreaterThan(0);
        expect(htmlToPlainText(html).length).toBeGreaterThan(0);
      }
    }
    // 英文正文转 HTML 后仍零汉字
    for (const article of seedContentEn.news) {
      expect(bodyToHtml(article.body ?? "")).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });
});

describe("editor serialization", () => {
  it("round-trips editor output through sanitize unchanged", () => {
    const editorHtml = "<h2>小标题</h2><p>段落<strong>重点</strong>，"
      + '<a href="https://example.com" target="_blank" rel="noopener noreferrer">链接</a></p>'
      + '<p><img src="https://example.com/x.webp" alt="" loading="lazy"></p>';
    expect(sanitizeHtml(editorHtml)).toBe(editorHtml);
  });

  it("extracts plain text for required checks and word count", () => {
    expect(htmlToPlainText("<p><br></p>")).toBe("");
    expect(htmlToPlainText("<h2>标题</h2><p>正文</p>")).toBe("标题\n正文");
    expect(htmlToPlainText("纯文本")).toBe("纯文本");
  });
});
