import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold, Eraser, Heading2, Heading3, ImagePlus, Italic, Link2, List,
  ListOrdered, LoaderCircle, Minus, Pilcrow, Quote, Redo2,
  Strikethrough, Underline, Undo2, Unlink, X,
} from "lucide-react";
import { toast } from "sonner";
import { adminUploadMedia } from "@/lib/api";
import { bodyToHtml, htmlToPlainText, sanitizeHtml } from "@/lib/richText";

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
};

const emptyActive: ActiveState = {
  bold: false, italic: false, underline: false, strike: false,
  ul: false, ol: false, block: "p",
};

export function RichTextEditor({ value, onChange, placeholder, onUploadingChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [active, setActive] = useState<ActiveState>(emptyActive);
  const [isEmpty, setIsEmpty] = useState(() => !htmlToPlainText(value));
  const [wordCount, setWordCount] = useState(() => htmlToPlainText(value).length);
  const [uploading, setUploading] = useState(false);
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
    const html = sanitizeHtml(editor.innerHTML);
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
    try {
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        ul: document.queryCommandState("insertUnorderedList"),
        ol: document.queryCommandState("insertOrderedList"),
        block: (document.queryCommandValue("formatBlock") || "p").toLowerCase(),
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

  const uploadAndInsert = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("请上传 JPG、PNG 或 WebP 图片");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      toast.error("单张图片不能超过 4 MB");
      return;
    }
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const url = await adminUploadMedia(file);
      insertHtmlAtCursor(`<p><img src="${url}" alt=""></p><p><br></p>`);
      toast.success("图片已插入正文");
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

  return <div className="rte">
    <div className="rte-toolbar" role="toolbar" aria-label="正文编辑工具栏">
      {tool("撤销", <Undo2 size={16} />, () => exec("undo"))}
      {tool("重做", <Redo2 size={16} />, () => exec("redo"))}
      <span className="rte-divider" />
      {tool("正文", <Pilcrow size={16} />, () => exec("formatBlock", "p"), active.block === "p")}
      {tool("二级标题", <Heading2 size={16} />, () => exec("formatBlock", "h2"), active.block === "h2")}
      {tool("三级标题", <Heading3 size={16} />, () => exec("formatBlock", "h3"), active.block === "h3")}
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
      {tool("插入链接", <Link2 size={16} />, () => { refreshActive(); setLinkOpen((open) => !open); }, linkOpen)}
      {tool("取消链接", <Unlink size={16} />, () => exec("unlink"))}
      {tool(
        uploading ? "图片上传中…" : "插入图片",
        uploading ? <LoaderCircle size={16} className="spin" /> : <ImagePlus size={16} />,
        () => { refreshActive(); fileRef.current?.click(); },
        false,
        uploading,
      )}
      <span className="rte-divider" />
      {tool("清除格式", <Eraser size={16} />, () => exec("removeFormat"))}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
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
      <span>选中文字后点工具栏排版；可直接粘贴图片自动上传</span>
      <span>{wordCount} 字</span>
    </div>
  </div>;
}
