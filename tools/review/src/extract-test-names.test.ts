import { describe, expect, it } from "vitest";
import { extractTestNames } from "./extract-test-names.ts";

describe("extractTestNames", () => {
  it("joins nested describe blocks with the test name", () => {
    const source = `
describe("sendSurvey", () => {
  it("sends one email", () => {
    expect({ a: 1 }).toEqual({ a: 1 });
  });

  describe('when the event is unknown', () => {
    test(\`returns not found\`, async () => {});
  });

  it("skips opted-out people", () => {});
});

it("runs at the top level", () => {});
`;

    expect(extractTestNames(source)).toEqual([
      "sendSurvey › sends one email",
      "sendSurvey › when the event is unknown › returns not found",
      "sendSurvey › skips opted-out people",
      "runs at the top level",
    ]);
  });

  it("reads modifiers and table tests", () => {
    const source = `
describe.skip("scripts", () => {
  it.each(nextScripts)("%s disables telemetry", () => {});
  it.todo("covers start");
});
`;

    expect(extractTestNames(source)).toEqual([
      "scripts › %s disables telemetry",
      "scripts › covers start",
    ]);
  });

  it("unescapes quotes in names", () => {
    expect(extractTestNames(`it("doesn\\"t break", () => {});`)).toEqual(['doesn"t break']);
  });

  it("returns nothing for a file without tests", () => {
    expect(extractTestNames("export const a = 1;")).toEqual([]);
  });
});
