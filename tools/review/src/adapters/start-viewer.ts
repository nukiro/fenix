import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { CheckState } from "../check-state.ts";
import { type FileView, renderFilePage } from "../render-file-page.ts";
import { renderHomePage } from "../render-home-page.ts";
import type { Report } from "../report.ts";

export type ViewerDependencies = {
  readonly report: Report;
  readonly state: CheckState;
  onToggle(path: string): Promise<CheckState>;
  /** Scripts served at `/assets/<name>`: the viewer's own and Mermaid's bundle. */
  readonly assets: Readonly<Record<string, string>>;
};

export type Viewer = {
  readonly url: string;
  close(): Promise<void>;
};

// Only on this machine (HARDENING.md).
const HOST = "127.0.0.1";

// Only the viewer's own script files run: no inline script and nothing from outside, so markup a
// PR managed to inject still runs nothing. Mermaid draws SVG with inline styles.
const SECURITY_HEADERS = {
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  // Not `no-referrer`: with it, browsers send `Origin: null` on form posts and every check is
  // rejected. `same-origin` keeps the real origin for our own posts and sends nothing elsewhere.
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};

const HTML = { "Content-Type": "text/html; charset=utf-8" };
const SCRIPT = { "Content-Type": "text/javascript; charset=utf-8" };

const send = (response: ServerResponse, status: number, body = "", headers = {}): void => {
  response.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  response.end(body);
};

/** Serves the report on 127.0.0.1; checking a file is a same-origin form post. */
export const startViewer = async (
  deps: ViewerDependencies,
  options: { readonly port: number },
): Promise<Viewer> => {
  let state = deps.state;
  // Toggles run one at a time, so two quick clicks can't overwrite each other's state.
  let toggling: Promise<unknown> = Promise.resolve();
  let origins: readonly string[] = [];

  const fileIndex = (raw: string | undefined): number | undefined => {
    const index = Number(raw);
    return Number.isInteger(index) && index >= 0 && index < deps.report.files.length
      ? index
      : undefined;
  };

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    // A foreign Host means another site resolved its name to us (DNS rebinding).
    if (!origins.includes(`http://${request.headers.host ?? ""}`)) {
      send(response, 403, "Forbidden");
      return;
    }
    const url = new URL(request.url ?? "/", `http://${HOST}`);
    const page = /^\/files\/(\d+)$/.exec(url.pathname);
    const check = /^\/files\/(\d+)\/check$/.exec(url.pathname);
    const asset = /^\/assets\/([\w.-]+)$/.exec(url.pathname)?.[1];

    if (request.method === "GET" && url.pathname === "/") {
      send(response, 200, renderHomePage({ report: deps.report, state }), HTML);
    } else if (request.method === "GET" && asset !== undefined) {
      const script = Object.hasOwn(deps.assets, asset) ? deps.assets[asset] : undefined;
      if (script === undefined) return send(response, 404, "Not found");
      send(response, 200, script, SCRIPT);
    } else if (request.method === "GET" && page) {
      const index = fileIndex(page[1]);
      if (index === undefined) return send(response, 404, "Not found");
      const view: FileView = url.searchParams.get("view") === "full" ? "full" : "diff";
      send(response, 200, renderFilePage({ report: deps.report, index, view, state }), HTML);
    } else if (request.method === "POST" && check) {
      // Only our own pages may post a check: it can set `human-review` in the reviewer's name.
      if (!origins.includes(request.headers.origin ?? "")) return send(response, 403, "Forbidden");
      const index = fileIndex(check[1]);
      const file = index === undefined ? undefined : deps.report.files[index];
      if (!file) return send(response, 404, "Not found");
      const toggle = toggling.then(() => deps.onToggle(file.path));
      toggling = toggle.catch(() => undefined);
      state = await toggle;
      send(response, 303, "", { Location: `/files/${index}` });
    } else {
      send(response, 404, "Not found");
    }
  };

  const server = createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      console.error(error);
      if (!response.headersSent) send(response, 500, "Something went wrong; see the terminal.");
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, HOST, resolve);
  });
  const { port } = server.address() as AddressInfo;
  origins = [`http://${HOST}:${port}`, `http://localhost:${port}`];

  return {
    url: `http://${HOST}:${port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
};
