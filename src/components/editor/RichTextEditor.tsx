"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn, safeHttpUrl } from "@/lib/utils";

function ToolbarButton({
  active,
  onClick,
  label,
  disabled,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-md text-mist transition-colors hover:bg-white/[0.06] hover:text-ivory disabled:opacity-40",
        active && "bg-gold/[0.12] text-gold-light",
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-4 w-px shrink-0 bg-line-soft" aria-hidden />;
}

function LinkControls({
  editor,
  onDone,
}: {
  editor: Editor;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(editor.getAttributes("link").href ?? "");
  const [invalid, setInvalid] = useState(false);

  const apply = () => {
    if (!value.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      onDone();
      return;
    }
    const normalized = safeHttpUrl(value);
    if (!normalized) {
      setInvalid(true);
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
    onDone();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line-soft bg-black/20 px-2.5 py-2">
      <Link2 className="ms-1 size-3.5 text-faint" aria-hidden />
      <input
        autoFocus
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setInvalid(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
          if (event.key === "Escape") onDone();
        }}
        placeholder="https://example.com"
        className="surface-input h-8 min-w-40 flex-1 px-2.5 text-xs"
        aria-label={t("common.linkUrl")}
      />
      <button
        type="button"
        onClick={apply}
        className="h-8 rounded-md bg-gold/15 px-2.5 text-[11px] font-medium text-gold-light transition-colors hover:bg-gold/25"
      >
        {t("common.apply")}
      </button>
      <button
        type="button"
        onClick={() => {
          editor.chain().focus().extendMarkRange("link").unsetLink().run();
          onDone();
        }}
        className="flex size-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-white/5 hover:text-ivory"
        aria-label="Remove link"
        title="Remove link"
      >
        <Unlink className="size-3.5" />
      </button>
      {invalid ? (
        <span className="w-full ps-6 text-[10px] text-danger">Enter a valid http(s) link.</span>
      ) : null}
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  onImageUpload,
  imageUploadDisabled,
  minHeightClassName = "min-h-52",
  ariaLabel,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  onImageUpload?: (file: File) => Promise<string | null>;
  imageUploadDisabled?: boolean;
  minHeightClassName?: string;
  ariaLabel?: string;
}) {
  const { t } = useI18n();
  const [showLink, setShowLink] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: "noopener noreferrer nofollow",
            target: "_blank",
          },
        },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({
        placeholder:
          placeholder ||
          (t("common.language") === "Language" ? "Start writing…" : "ابدأ الكتابة…"),
      }),
    ],
    content: value || "",
    onUpdate: ({ editor: current }) => {
      onChange(current.getHTML());
    },
    editorProps: {
      attributes: {
        class: "tiptap",
        dir: "auto",
        "aria-label": ariaLabel || "Rich text editor",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (editor.isFocused) return;
    const current = editor.getHTML();
    if (value !== current) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  const addImage = async (file: File | undefined) => {
    if (!file || !editor || !onImageUpload) return;
    setUploading(true);
    try {
      const url = await onImageUpload(file);
      if (url) editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="editor-shell overflow-hidden rounded-xl border border-line-soft bg-black/25 transition-shadow">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line-soft bg-black/20 p-1.5">
        <ToolbarButton
          label="Bold"
          active={editor?.isActive("bold")}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Italic"
          active={editor?.isActive("italic")}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Underline"
          active={editor?.isActive("underline")}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Strikethrough"
          active={editor?.isActive("strike")}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        >
          <Strikethrough className="size-3.5" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Heading 1"
          active={editor?.isActive("heading", { level: 1 })}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Heading 2"
          active={editor?.isActive("heading", { level: 2 })}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="size-3.5" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Bullet list"
          active={editor?.isActive("bulletList")}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Numbered list"
          active={editor?.isActive("orderedList")}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Quote"
          active={editor?.isActive("blockquote")}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Code"
          active={editor?.isActive("code")}
          onClick={() => editor?.chain().focus().toggleCode().run()}
        >
          <Code className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Horizontal rule"
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="size-3.5" />
        </ToolbarButton>
        <Divider />
        <ToolbarButton
          label="Link"
          active={editor?.isActive("link")}
          onClick={() => setShowLink((current) => !current)}
        >
          <Link2 className="size-3.5" />
        </ToolbarButton>
        {onImageUpload ? (
          <ToolbarButton
            label={imageUploadDisabled ? t("notes.imageUnavailable") : t("notes.addImage")}
            disabled={imageUploadDisabled || uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}
          </ToolbarButton>
        ) : null}
        <Divider />
        <ToolbarButton
          label="Undo"
          disabled={!editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="size-3.5" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          disabled={!editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="size-3.5" />
        </ToolbarButton>
        {onImageUpload ? (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(event) => void addImage(event.target.files?.[0])}
          />
        ) : null}
      </div>
      {showLink && editor ? (
        <LinkControls editor={editor} onDone={() => setShowLink(false)} />
      ) : null}
      <EditorContent
        editor={editor}
        className={cn(
          "rich-content",
          minHeightClassName,
          "[&_.ProseMirror]:min-h-[inherit] [&_.ProseMirror]:pb-8",
          "[&_.ProseMirror-focused]:outline-none",
        )}
      />
      {imageUploadDisabled ? (
        <p className="border-t border-line-soft px-3 py-2 text-[10px] text-faint">
          {t("notes.imageUnavailable")}
        </p>
      ) : null}
    </div>
  );
}
