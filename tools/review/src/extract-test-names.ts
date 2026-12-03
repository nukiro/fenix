// A brace, or a describe/it/test call with its name: `it.each(rows)("name"`, `describe.skip('name'`.
const TOKEN =
  /[{}]|\b(describe|it|test)(?:\.\w+)*(?:\([^()]*\))?\(\s*(["'`])((?:\\.|(?!\2)[^\\])*)\2/g;

/**
 * Test names as "describe › it", read from the source without running it.
 * Nesting comes from brace depth, so braces inside strings can skew it: good enough for a review aid.
 */
export const extractTestNames = (source: string): readonly string[] => {
  const names: string[] = [];
  const blocks: { name: string; depth: number }[] = [];
  let depth = 0;

  for (const [token, kind, , rawName] of source.matchAll(TOKEN)) {
    if (token === "{") {
      depth++;
    } else if (token === "}") {
      depth--;
      while ((blocks.at(-1)?.depth ?? -1) >= depth) blocks.pop();
    } else {
      const name = (rawName ?? "").replace(/\\(.)/g, "$1");
      if (kind === "describe") blocks.push({ name, depth });
      else names.push([...blocks.map((block) => block.name), name].join(" › "));
    }
  }

  return names;
};
