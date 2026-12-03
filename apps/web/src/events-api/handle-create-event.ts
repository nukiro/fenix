import type {
  SendSurvey,
  SendSurveyError,
  SendSurveyInput,
} from "@fenix/core/use-cases/send-survey.ts";

type ErrorCode = SendSurveyError | "invalid-body";

const ERRORS: Readonly<
  Record<Exclude<ErrorCode, "invalid-body">, { status: number; message: string }>
> = {
  "invalid-api-key": {
    status: 401,
    message: "The API key is missing or invalid. Send it as `Authorization: Bearer <API key>`.",
  },
  "event-not-found": { status: 404, message: "Your company has no event with this key." },
  "window-passed": {
    status: 422,
    message: "The event happened 7 or more days ago: it's too late to ask about it.",
  },
  "occurred-in-future": {
    status: 422,
    message: "`occurredAt` is in the future: send the event once the person has lived it.",
  },
  "send-failed": { status: 502, message: "The survey email couldn't be sent. Try again later." },
};

const errorResponse = (error: ErrorCode, status: number, message: string): Response =>
  Response.json({ error, message }, { status });

const BEARER = /^Bearer (\S+)$/;
// Format check only: whether the address exists, only delivery can tell.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type BodyResult =
  | { readonly ok: true; readonly body: Omit<SendSurveyInput, "apiKey"> }
  | { readonly ok: false; readonly message: string };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseBody = async (request: Request): Promise<BodyResult> => {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    json = undefined;
  }
  if (!isObject(json)) return { ok: false, message: "The body must be a JSON object." };

  const { event, email, occurredAt } = json;
  if (typeof event !== "string" || event === "") {
    return { ok: false, message: "`event` must be the event key." };
  }
  if (typeof email !== "string" || !EMAIL.test(email)) {
    return { ok: false, message: "`email` must be an email address." };
  }
  const occurredAtDate = typeof occurredAt === "string" ? new Date(occurredAt) : null;
  if (!occurredAtDate || Number.isNaN(occurredAtDate.getTime())) {
    return { ok: false, message: "`occurredAt` must be an ISO 8601 date and time." };
  }
  return { ok: true, body: { eventKey: event, email, occurredAt: occurredAtDate } };
};

/** `POST /api/events` (STACK.md, Events API): validates at the edge, then sends the survey. */
export const handleCreateEvent = async (
  request: Request,
  sendSurvey: SendSurvey,
): Promise<Response> => {
  const apiKey = BEARER.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!apiKey) {
    const { status, message } = ERRORS["invalid-api-key"];
    return errorResponse("invalid-api-key", status, message);
  }

  const parsed = await parseBody(request);
  if (!parsed.ok) return errorResponse("invalid-body", 422, parsed.message);

  const result = await sendSurvey({ apiKey, ...parsed.body });
  if (result.ok) return new Response(null, { status: 202 });

  const { status, message } = ERRORS[result.error];
  return errorResponse(result.error, status, message);
};
