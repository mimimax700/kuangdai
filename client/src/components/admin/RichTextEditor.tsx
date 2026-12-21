import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Eraser,
  Heading2, Heading3, ImagePlus, IndentIncrease, Italic, Link2, List,
  ListOrdered, LoaderCircle, Minus, Pilcrow, Quote, Redo2,
  Strikethrough, Underline, Undo2, Unlink, X,
} from "lucide-react";
import { toast } from "sonner";
import { adminUploadMediaWithInfo, type UploadStatus } from "@/lib/api";
import { formatBytes } from "@/lib/imageCompress";
import {
  bodyToHtml, FONT_SIZE_OPTIONS, htmlToPlainText, LINE_HEIGHT_OPTIONS,
  PARAGRAPH_GAP_OPTIONS, sanitizeHtml, TEXT_INDENT_VALUE,
} from "@/lib/richText";

// 现代简洁富文本编辑器：contentEditable + 一行工具栏。
// 产出经白名单清洗的 HTML；粘贴外部内容自动清洗，粘贴图片自动上传。

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  onUploadingChange?: (uploading: boolean) => void;
};

type ActiveState = {
  bold: boolean; italic: boolean; underline: boolean; strike: boolean;
  ul: boolean; ol: boolean; block: string;
  align: string; indent: boolean;
  fontSize: string; lineHeight: string; paragraphGap: string;
};

const emptyActive: ActiveState = {
  bold: false, italic: false, underline: false, strike: false,
  ul: false, ol: false, block: "p",
  align: "left", indent: false, fontSize: "", lineHeight: "", paragraphGap: "",
};

const BLOCK_SELECTOR = "p,h2,h3,li,blockquote";

export function RichTextEditor({ value, onChange, placeholder, onUploadingChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<ActiveState>(emptyActive);
  const [isEmpty, setIsEmpty] = useState(() => !htmlToPlainText(value));
  const [wordCount, setWordCount] = useState(() => htmlToPlainText(value).length);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("uploading");
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  // 初始内容只写入一次：旧纯文本自动转段落，HTML 过清洗；之后由编辑区自身维护，
  // 避免受控回写打断光标。
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.innerHTML = bodyToHtml(value);
    document.execCommand("styleWithCSS", false, "false");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    // 清掉光标处设字号留下的空 span（零宽字符已由清洗器去除）
    const html = sanitizeHtml(editor.innerHTML)
      .replace(/<span style="font-size:\d+px"><\/span>/g, "");
    const text = htmlToPlainText(html);
    setIsEmpty(!text && !html.includes("<img"));
    setWordCount(text.length);
    onChange(text || html.includes("<img") ? html : "");
  }, [onChange]);

  const refreshActive = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    if (!editor.contains(selection.anchorNode)) return;
    savedRange.current = selection.getRangeAt(0).cloneRange();
    const anchor = selection.anchorNode instanceof Element
      ? selection.anchorNode : selection.anchorNode?.parentElement;
    const blockEl = anchor?.closest(BLOCK_SELECTOR) as HTMLElement | null;
    const fontSpan = anchor?.closest("span") as HTMLElement | null;
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
        block: (document.queryCommandValue("formatBlock") || blockEl?.tagName || "p").toLowerCase(),
        align: blockEl?.style.textAlign || "left",
        indent: blockEl?.style.textIndent === TEXT_INDENT_VALUE,
        fontSize: fontSpan?.style.fontSize ?? "",
        lineHeight: blockEl?.style.lineHeight ?? "",
        paragraphGap: blockEl?.style.marginBottom ?? "",
      });
    } catch { /* 个别浏览器查询失败时保持原状态 */ }
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActive);
    return () => document.removeEventListener("selectionchange", refreshActive);
  }, [refreshActive]);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
    refreshActive();
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (selection && savedRange.current) {
      selection.removeAllRanges();
      selection.addRange(savedRange.current);
    }
  };

  const insertHtmlAtCursor = (html: string) => {
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    emit();
    refreshActive();
  };

  /** 选区覆盖的全部段落块（p/h2/h3/li/blockquote）；无选区时取光标所在段落。 */
  const selectedBlocks = (): HTMLElement[] => {
    const editor = editorRef.current;
    const range = savedRange.current;
    if (!editor || !range) return [];
    const blocks = Array.from(editor.querySelectorAll<HTMLElement>(BLOCK_SELECTOR))
      .filter((block) => range.intersectsNode(block));
    if (blocks.length) return blocks;
    const anchor = range.startContainer instanceof Element
      ? range.startContainer : range.startContainer.parentElement;
    const block = anchor?.closest(BLOCK_SELECTOR) as HTMLElement | null;
    return block && editor.contains(block) ? [block] : [];
  };

  const applyParagraphStyle = (property: "textAlign" | "lineHeight" | "marginBottom", value: string) => {
    restoreSelection();
    for (const block of selectedBlocks()) block.style[property] = value;
    emit();
    refreshActive();
  };

  const toggleIndent = (wholeArticle = false) => {
    restoreSelection();
    const editor = editorRef.current;
    const blocks = wholeArticle && editor
      ? Array.from(editor.querySelectorAll<HTMLElement>("p"))
      : selectedBlocks();
    if (!blocks.length) return;
    const allIndented = blocks.every((block) => block.style.textIndent === TEXT_INDENT_VALUE);
    for (const block of blocks) block.style.textIndent = allIndented ? "" : TEXT_INDENT_VALUE;
    emit();
    refreshActive();
  };

  const applyFontSize = (value: string) => {
    if (!value) return;
    restoreSelection();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    const span = document.createElement("span");
    span.style.fontSize = value;
    if (range.collapsed) {
      // 无选区：在光标处插入带字号的空 span（零宽字符占位，保存时清洗掉），
      // 后续输入继承该字号。
      span.textContent = "\u200b";
      range.insertNode(span);
      range.setStart(span.firstChild!, 1);
      range.collapse(true);
    } else {
      const fragment = range.extractContents();
      // 去掉选区内旧的字号 span，避免内层小字号盖住新设置
      fragment.querySelectorAll("span").forEach((inner) => {
        if (inner.style.fontSize) inner.replaceWith(...Array.from(inner.childNodes));
      });
      span.appendChild(fragment);
      range.insertNode(span);
      range.selectNodeContents(span);
    }
    selection.removeAllRanges();
    selection.addRange(range);
    emit();
    refreshActive();
  };

  const clearFormat = () => {
    restoreSelection();
    document.execCommand("removeFormat");
    for (const block of selectedBlocks()) {
      block.style.textAlign = "";
      block.style.textIndent = "";
      block.style.lineHeight = "";
      block.style.marginBottom = "";
    }
    const range = savedRange.current;
    editorRef.current?.querySelectorAll("span").forEach((span) => {
      if (span.style.fontSize && range?.intersectsNode(span)) {
        span.replaceWith(...Array.from(span.childNodes));
      }
    });
    emit();
    refreshActive();
  };

  const uploadAndInsert = async (file: File) => {
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const result = await adminUploadMediaWithInfo(file, setUploadStatus);
      insertHtmlAtCursor(`<p><img src="${result.url}" alt=""></p><p><br></p>`);
      toast.success(result.compressed
        ? `图片已自动压缩并插入正文（${formatBytes(result.originalSize)} → ${formatBytes(result.finalSize)}）`
        : "图片已插入正文");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "图片上传失败，请稍后重试");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const handlePaste = (event: React.ClipboardEvent) => {
    const imageFile = Array.from(event.clipboardData.files).find((file) => file.type.startsWith("image/"));
    if (imageFile) {
      event.preventDefault();
      void uploadAndInsert(imageFile);
      return;
    }
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    event.preventDefault();
    if (html) {
      // 清洗 Word / 网页粘贴的冗余样式与类名，只保留基本结构
      const clean = sanitizeHtml(html);
      if (clean) { insertHtmlAtCursor(clean); return; }
    }
    if (text) {
      restoreSelection();
      document.execCommand("insertText", false, text);
      emit();
    }
  };

  const applyLink = () => {
    const raw = linkUrl.trim();
    if (!raw) return;
    const url = /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(raw) ? raw : `https://${raw}`;
    setLinkOpen(false);
    setLinkUrl("");
    restoreSelection();
    document.execCommand("createLink", false, url);
    emit();
    refreshActive();
  };

  const tool = (
    label: string,
    icon: React.ReactNode,
    action: () => void,
    isActive = false,
    disabled = false,
  ) => (
    <button
      type="button"
      className={`rte-tool${isActive ? " is-active" : ""}`}
      title={label}
      aria-label={label}
      aria-pressed={isActive}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
    >{icon}</button>
  );

  const selectTool = (
    label: string,
    value: string,
    options: readonly { label: string; value: string }[],
    onPick: (value: string) => void,
  ) => (
    <label className="rte-select-wrap"><span>{label}</span><select
      className="rte-select"
      title={label}
      aria-label={label}
      value={value}
      onMouseDown={refreshActive}
      onChange={(event) => onPick(event.target.value)}
    >
      <option value="">默认</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select></label>
  );

  return <div className="rte">
    <div className="rte-toolbar" role="toolbar" aria-label="正文编辑工具栏">
      {tool("撤销", <Undo2 size={16} />, () => exec("undo"))}
      {tool("重做", <Redo2 size={16} />, () => exec("redo"))}
      <span className="rte-divider" />
      {tool("正文", <Pilcrow size={16} />, () => exec("formatBlock", "p"), active.block === "p")}
      {tool("二级标题", <Heading2 size={16} />, () => exec("formatBlock", "h2"), active.block === "h2")}
      {tool("三级标题", <Heading3 size={16} />, () => exec("formatBlock", "h3"), active.block === "h3")}
      {selectTool("字号", active.fontSize, FONT_SIZE_OPTIONS, applyFontSize)}
      <span className="rte-divider" />
      {tool("加粗", <Bold size={16} />, () => exec("bold"), active.bold)}
      {tool("斜体", <Italic size={16} />, () => exec("italic"), active.italic)}
      {tool("下划线", <Underline size={16} />, () => exec("underline"), active.underline)}
      {tool("删除线", <Strikethrough size={16} />, () => exec("strikeThrough"), active.strike)}
      <span className="rte-divider" />
      {tool("无序列表", <List size={16} />, () => exec("insertUnorderedList"), active.ul)}
      {tool("有序列表", <ListOrdered size={16} />, () => exec("insertOrderedList"), active.ol)}
      {tool("引用", <Quote size={16} />, () => exec("formatBlock", "blockquote"), active.block === "blockquote")}
      {tool("分隔线", <Minus size={16} />, () => exec("insertHorizontalRule"))}
      <span className="rte-divider" />
      {tool("左对齐", <AlignLeft size={16} />, () => applyParagraphStyle("textAlign", "left"), active.align === "left")}
      {tool("居中对齐", <AlignCenter size={16} />, () => applyParagraphStyle("textAlign", "center"), active.align === "center")}
      {tool("右对齐", <AlignRight size={16} />, () => applyParagraphStyle("textAlign", "right"), active.align === "right")}
      {tool("两端对齐", <AlignJustify size={16} />, () => applyParagraphStyle("textAlign", "justify"), active.align === "justify")}
      {tool("首行缩进", <IndentIncrease size={16} />, () => toggleIndent(), active.indent)}
      <button
        type="button"
        className="rte-tool rte-tool-text"
        title="全文段落首行缩进（再点一次取消）"
        aria-label="全文首行缩进"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => toggleIndent(true)}
      >全文缩进</button>
      {selectTool("行距", active.lineHeight, LINE_HEIGHT_OPTIONS,
        (value) => { if (value) applyParagraphStyle("lineHeight", value); })}
      {selectTool("段距", active.paragraphGap, PARAGRAPH_GAP_OPTIONS,
        (value) => { if (value) applyParagraphStyle("marginBottom", value); })}
      <span className="rte-divider" />
      {tool("插入链接", <Link2 size={16} />, () => { refreshActive(); setLinkOpen((open) => !open); }, linkOpen)}
      {tool("取消链接", <Unlink size={16} />, () => exec("unlink"))}
      {tool(
        uploading ? (uploadStatus === "compressing" ? "图片压缩中…" : "图片上传中…") : "插入图片",
        uploading ? <LoaderCircle size={16} className="spin" /> : <ImagePlus size={16} />,
        () => { refreshActive(); fileRef.current?.click(); },
        false,
        uploading,
      )}
      <span className="rte-divider" />
      {tool("清除格式", <Eraser size={16} />, clearFormat)}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,.heic,.heif"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void uploadAndInsert(file);
        }}
      />
    </div>
    {linkOpen && <div className="rte-linkbar">
      <Link2 size={15} />
      <input
        value={linkUrl}
        onChange={(event) => setLinkUrl(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }}
        placeholder="输入链接地址，例如 https://example.com"
        autoFocus
      />
      <button type="button" className="rte-link-apply" onClick={applyLink}>确定</button>
      <button type="button" className="rte-link-cancel" aria-label="取消插入链接" onClick={() => setLinkOpen(false)}><X size={15} /></button>
    </div>}
    <div
      ref={editorRef}
      className={`rte-body article-body${isEmpty ? " is-empty" : ""}`}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-multiline="true"
      aria-label="文章正文编辑区"
      data-placeholder={placeholder ?? "在这里输入正文，可插入标题、列表、链接和图片…"}
      onInput={() => { emit(); refreshActive(); }}
      onPaste={handlePaste}
      onKeyUp={refreshActive}
      onMouseUp={refreshActive}
      onFocus={refreshActive}
    />
    <div className="rte-footer">
      <span>选中文字后点工具栏排版；段落设置作用于光标所在段或选中多段；可粘贴图片自动上传</span>
      <span>{wordCount} 字</span>
    </div>
  </div>;
}
