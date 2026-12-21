import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichTextEditor } from "./RichTextEditor";

describe("RichTextEditor", () => {
  it("renders a compact Chinese toolbar and editable area", () => {
    const html = renderToStaticMarkup(
      <RichTextEditor value={"旧文章第一段\n\n第二段"} onChange={() => undefined} />,
    );
    for (const label of [
      "撤销", "重做", "正文", "二级标题", "三级标题", "加粗", "斜体",
      "下划线", "删除线", "无序列表", "有序列表", "引用", "分隔线",
      "插入链接", "取消链接", "插入图片", "清除格式",
      "左对齐", "居中对齐", "右对齐", "两端对齐", "首行缩进", "全文首行缩进",
    ]) {
      expect(html).toContain(`aria-label="${label}"`);
    }
    // 字号 / 行距 / 段距下拉及档位
    for (const label of ["字号", "行距", "段距"]) {
      expect(html).toContain(`aria-label="${label}"`);
    }
    for (const option of ["小", "标准", "大", "特大", "紧凑", "宽松", "无"]) {
      expect(html).toContain(`>${option}</option>`);
    }
    expect(html).toContain('contentEditable="true"');
    expect(html).toContain("字");
  });
});
