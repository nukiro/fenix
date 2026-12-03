import hljs from "highlight.js/lib/common";

// Extensions highlight.js doesn't know by name.
const LANGUAGE_BY_EXTENSION: Readonly<Record<string, string>> = {
  tsx: "typescript",
  mts: "typescript",
  cts: "typescript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
};

const escapeHtml = (source: string): string =>
  source.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const languageFor = (path: string): string | undefined => {
  const name = path.split("/").at(-1) ?? "";
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return undefined;
  const extension = name.slice(dot + 1).toLowerCase();
  const language = LANGUAGE_BY_EXTENSION[extension] ?? extension;
  return hljs.getLanguage(language) ? language : undefined;
};

/** Splits highlighted HTML into lines, closing spans at each line end and reopening them on the next. */
const splitLines = (html: string): string[] => {
  const lines: string[] = [];
  const open: string[] = [];
  let line = "";
  for (const part of html.split(/(<span[^>]*>|<\/span>|\n)/)) {
    if (part === "\n") {
      lines.push(line + "</span>".repeat(open.length));
      line = open.join("");
    } else {
      if (part.startsWith("<span")) open.push(part);
      else if (part === "</span>") open.pop();
      line += part;
    }
  }
  lines.push(line);
  return lines;
};

/**
 * The file highlighted as a whole, one HTML line per source line, so tokens that span lines
 * (comments, template strings) stay right when the viewer shows single diff lines.
 */
export const highlightLines = (source: string, path: string): readonly string[] => {
  if (source === "") return [];
  const language = languageFor(path);
  const html = language ? hljs.highlight(source, { language }).value : escapeHtml(source);
  const lines = splitLines(html);
  return source.endsWith("\n") ? lines.slice(0, -1) : lines;
};
