import type { Report, ReportFile } from "./report.ts";

/** A small report for tests: one file per priority, plus a deleted one. */
export const reportFixture = (overrides: Partial<Report> = {}): Report => ({
  pr: 42,
  title: "Send surveys",
  url: "https://github.com/nukiro/fenix/pull/42",
  base: "base-sha",
  head: "head-sha",
  files: [sendSurvey, clock, packageJson, oldFile],
  ...overrides,
});

const sendSurvey: ReportFile = {
  path: "src/send-survey.ts",
  status: "modified",
  binary: false,
  priority: "must",
  purpose: "The send survey use case & its <rules>.",
  explanation: "The use case: <sends> one email.",
  decision: "One email per survey.",
  before: "const a = 1;\n/* one\ntwo */\n",
  after: "const a = 2;\n/* one\ntwo */\nconst b = 3;\n",
  hunks: [
    {
      header: "@@ -1,3 +1,4 @@",
      lines: [
        { kind: "del", text: "const a = 1;", oldLine: 1 },
        { kind: "add", text: "const a = 2;", newLine: 1 },
        { kind: "context", text: "/* one", oldLine: 2, newLine: 2 },
        { kind: "context", text: "two */", oldLine: 3, newLine: 3 },
        { kind: "add", text: "const b = 3;", newLine: 4 },
      ],
    },
  ],
  tests: {
    path: "src/send-survey.test.ts",
    names: [
      "sendSurvey › sends one email",
      "sendSurvey › skips opted-out people",
      "sendSurvey › when the event is unknown › returns not found",
      "runs at the top level",
    ],
  },
};

const clock: ReportFile = {
  path: "src/clock.ts",
  status: "added",
  binary: false,
  priority: "should",
  explanation: "New port.",
  after: "export interface Clock {}\n",
  hunks: [
    {
      header: "@@ -0,0 +1 @@",
      lines: [{ kind: "add", text: "export interface Clock {}", newLine: 1 }],
    },
  ],
};

const packageJson: ReportFile = {
  path: "package.json",
  status: "modified",
  binary: false,
  priority: "optional",
  before: "{}\n",
  after: '{ "a": 1 }\n',
  hunks: [
    {
      header: "@@ -1 +1 @@",
      lines: [
        { kind: "del", text: "{}", oldLine: 1 },
        { kind: "add", text: '{ "a": 1 }', newLine: 1 },
      ],
    },
  ],
};

const oldFile: ReportFile = {
  path: "src/old.ts",
  status: "deleted",
  binary: false,
  priority: "optional",
  before: "export const old = 1;\n",
  hunks: [
    {
      header: "@@ -1 +0,0 @@",
      lines: [{ kind: "del", text: "export const old = 1;", oldLine: 1 }],
    },
  ],
};
