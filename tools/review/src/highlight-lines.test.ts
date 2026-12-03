import { describe, expect, it } from "vitest";
import { highlightLines } from "./highlight-lines.ts";

const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("highlightLines", () => {
  it("returns one highlighted line per source line", () => {
    const lines = highlightLines("const a = 1;\nconst b = 2;\n", "src/a.ts");

    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('<span class="hljs-keyword">const</span>');
    expect(text(lines[1] ?? "")).toBe("const b = 2;");
  });

  it("closes and reopens spans that cross lines", () => {
    const lines = highlightLines("/* one\ntwo */\nconst a = 1;", "a.ts");

    expect(lines).toEqual([
      '<span class="hljs-comment">/* one</span>',
      '<span class="hljs-comment">two */</span>',
      expect.stringContaining("hljs-keyword"),
    ]);
  });

  it("escapes files in languages it doesn't know", () => {
    expect(highlightLines("<b>&</b>\n", "notes.unknown")).toEqual(["&lt;b&gt;&amp;&lt;/b&gt;"]);
  });

  it("maps tsx and extension-less files", () => {
    expect(highlightLines("const a = 1;", "page.tsx")[0]).toContain("hljs-keyword");
    expect(highlightLines("FROM node", "Dockerfile")).toEqual(["FROM node"]);
  });

  it("returns no lines for an empty file", () => {
    expect(highlightLines("", "a.ts")).toEqual([]);
  });
});
