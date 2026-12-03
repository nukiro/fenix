import { getSendSurvey } from "../../../composition-root.ts";
import { handleCreateEvent } from "../../../events-api/handle-create-event.ts";

export const POST = (request: Request): Promise<Response> =>
  handleCreateEvent(request, getSendSurvey());
