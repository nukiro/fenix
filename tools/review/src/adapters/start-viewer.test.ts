import { request } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { type CheckState, EMPTY_CHECK_STATE } from "../check-state.ts";
import { reportFixture } from "../report-fixture.ts";
import { startViewer } from "./start-viewer.ts";

type Response = { status: number; headers: Record<string, unknown>; body: string };

const send = (
  url: string,
  options: { method?: string; headers?: Record<string, string> } = {},
): Promise<Response> =>
  new Promise((resolve, reject) => {
    const req = request(
      url,
      { method: options.method ?? "GET", headers: options.headers },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => {
          body += chunk;
        });
        res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
      },
    );
    req.on("error", reject);
    req.end();
  });

let viewer: Awaited<ReturnType<typeof startViewer>> | undefined;

const start = async (state: CheckState = EMPTY_CHECK_STATE) => {
  const toggled: string[] = [];
  viewer = await startViewer(
    {
      report: reportFixture(),
      state,
      onToggle: async (path) => {
        toggled.push(path);
        return { checked: new Set([path]), passed: false };
      },
      assets: { "viewer.js": "/* viewer */", "mermaid.js": "/* mermaid */" },
    },
    { port: 0 },
  );
  return { url: viewer.url, toggled };
};

afterEach(async () => {
  await viewer?.close();
  viewer = undefined;
});

describe("startViewer", () => {
  it("listens on 127.0.0.1 and serves the home page at /", async () => {
    const { url } = await start();

    const response = await send(`${url}/`);

    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(response.status).toBe(200);
    expect(response.body).toContain('<h1><a href="/" aria-current="page">Send surveys</a></h1>');
  });

  it("serves its own scripts", async () => {
    const { url } = await start();

    const viewerScript = await send(`${url}/assets/viewer.js`);
    const mermaid = await send(`${url}/assets/mermaid.js`);

    expect(viewerScript).toMatchObject({
      status: 200,
      body: "/* viewer */",
      headers: { "content-type": "text/javascript; charset=utf-8" },
    });
    expect(mermaid).toMatchObject({ status: 200, body: "/* mermaid */" });
    expect((await send(`${url}/assets/other.js`)).status).toBe(404);
  });

  it("serves a file page with the initial state, allowing only its own scripts", async () => {
    const { url } = await start({ checked: new Set(["src/send-survey.ts"]), passed: true });

    const response = await send(`${url}/files/0?view=full`);

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("text/html; charset=utf-8");
    expect(response.headers["content-security-policy"]).toContain("script-src 'self'");
    expect(response.body).toContain("src/send-survey.ts");
    expect(response.body).toContain("Reviewed (undo)");
    expect(response.body).toContain("<code>human-review</code> set");
  });

  it("answers 404 for unknown pages", async () => {
    const { url } = await start();

    expect((await send(`${url}/files/99`)).status).toBe(404);
    expect((await send(`${url}/nope`)).status).toBe(404);
  });

  it("toggles a check from its own origin and shows the new state", async () => {
    const { url, toggled } = await start();

    const response = await send(`${url}/files/0/check`, {
      method: "POST",
      headers: { origin: url },
    });

    expect(response).toMatchObject({ status: 303, headers: { location: "/files/0" } });
    expect(toggled).toEqual(["src/send-survey.ts"]);
    expect((await send(`${url}/files/0`)).body).toContain("Reviewed (undo)");
  });

  it("lets the browser send its origin on its own form posts, and nothing to other sites", async () => {
    const { url } = await start();

    // With `no-referrer`, browsers send `Origin: null` on form posts and every check is rejected.
    expect((await send(`${url}/files/0`)).headers["referrer-policy"]).toBe("same-origin");
  });

  it("rejects a check from another origin, a null one or without one", async () => {
    const { url, toggled } = await start();

    const foreign = await send(`${url}/files/0/check`, {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    const opaque = await send(`${url}/files/0/check`, {
      method: "POST",
      headers: { origin: "null" },
    });
    const missing = await send(`${url}/files/0/check`, { method: "POST" });

    expect([foreign.status, opaque.status, missing.status]).toEqual([403, 403, 403]);
    expect(toggled).toEqual([]);
  });

  it("rejects requests for another host name (DNS rebinding)", async () => {
    const { url } = await start();

    const response = await send(`${url}/files/0`, { headers: { host: "evil.example" } });

    expect(response.status).toBe(403);
  });
});
