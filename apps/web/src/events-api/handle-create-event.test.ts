import type {
  SendSurvey,
  SendSurveyError,
  SendSurveyInput,
} from "@fenix/core/use-cases/send-survey.ts";
import { describe, expect, it } from "vitest";
import { handleCreateEvent } from "./handle-create-event.ts";

const body = {
  event: "order-delivered",
  email: "person@example.com",
  occurredAt: "2026-12-01T10:00:00Z",
};

const request = (
  payload: unknown,
  headers: Record<string, string> = { Authorization: "Bearer fenix_key" },
) =>
  new Request("http://localhost:3000/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });

const recordingSendSurvey = () => {
  const inputs: SendSurveyInput[] = [];
  const sendSurvey: SendSurvey = async (input) => {
    inputs.push(input);
    return { ok: true };
  };
  return { sendSurvey, inputs };
};

const failingWith =
  (error: SendSurveyError): SendSurvey =>
  async () => ({ ok: false, error });

describe("handleCreateEvent", () => {
  it("sends the survey and answers 202 with no body", async () => {
    const { sendSurvey, inputs } = recordingSendSurvey();

    const response = await handleCreateEvent(request(body), sendSurvey);

    expect(response.status).toBe(202);
    expect(await response.text()).toBe("");
    expect(inputs).toEqual([
      {
        apiKey: "fenix_key",
        eventKey: "order-delivered",
        email: "person@example.com",
        occurredAt: new Date("2026-12-01T10:00:00Z"),
      },
    ]);
  });

  it.each([
    ["no Authorization header", {}],
    ["a non-Bearer Authorization header", { Authorization: "Basic abc" }],
    ["an empty Bearer key", { Authorization: "Bearer " }],
  ])("answers 401 for %s, without sending", async (_case, headers) => {
    const { sendSurvey, inputs } = recordingSendSurvey();

    const response = await handleCreateEvent(request(body, headers), sendSurvey);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: "invalid-api-key",
      message: expect.stringContaining("Authorization: Bearer"),
    });
    expect(inputs).toEqual([]);
  });

  it.each([
    ["malformed JSON", "{not json", "The body must be a JSON object."],
    ["a non-object body", [], "The body must be a JSON object."],
    ["a missing event", { ...body, event: undefined }, "`event` must be the event key."],
    ["an empty event", { ...body, event: "" }, "`event` must be the event key."],
    ["an invalid email", { ...body, email: "nope" }, "`email` must be an email address."],
    [
      "a missing occurredAt",
      { ...body, occurredAt: undefined },
      "`occurredAt` must be an ISO 8601 date and time.",
    ],
    [
      "an invalid occurredAt",
      { ...body, occurredAt: "yesterday" },
      "`occurredAt` must be an ISO 8601 date and time.",
    ],
  ])("answers 422 for %s, without sending", async (_case, payload, message) => {
    const { sendSurvey, inputs } = recordingSendSurvey();

    const response = await handleCreateEvent(request(payload), sendSurvey);

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "invalid-body", message });
    expect(inputs).toEqual([]);
  });

  it.each([
    ["invalid-api-key", 401],
    ["event-not-found", 404],
    ["window-passed", 422],
    ["occurred-in-future", 422],
    ["send-failed", 502],
  ] as const)("answers a %s result with %i and a message", async (error, status) => {
    const response = await handleCreateEvent(request(body), failingWith(error));

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error, message: expect.any(String) });
  });
});
