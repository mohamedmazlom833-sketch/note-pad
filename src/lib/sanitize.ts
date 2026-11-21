import "server-only";

import sanitizeHtml from "sanitize-html";

const allowedTags = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "hr",
  "a",
  "img",
];

export function sanitizeRichHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags,
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "loading"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: "a",
        attribs: {
          ...(attributes.href ? { href: attributes.href } : {}),
          target: "_blank",
          rel: "noopener noreferrer nofollow",
        },
      }),
      img: (_tagName, attributes) => {
        const src = attributes.src ?? "";
        const isLocalAttachment = /^\/api\/attachments\/[0-9a-f-]{36}$/i.test(src);
        const isRemoteHttps = /^https:\/\//i.test(src);
        if (!isLocalAttachment && !isRemoteHttps) {
          return { tagName: "span", attribs: {}, text: "" };
        }
        return {
          tagName: "img",
          attribs: {
            src,
            alt: attributes.alt ?? "",
            loading: "lazy",
            ...(attributes.width ? { width: attributes.width } : {}),
            ...(attributes.height ? { height: attributes.height } : {}),
          },
        };
      },
    },
    exclusiveFilter: (frame) => frame.tag === "span" && !frame.text.trim(),
  });
}

/** Search-friendly plain text from a rich HTML string. */
export function htmlToText(html: string): string {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
