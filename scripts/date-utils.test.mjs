import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import ts from "typescript";

const source = await readFile(new URL("../src/utils/date.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022
  }
});
const dateUtils = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);

const scheduleWindowSource = await readFile(
  new URL("../src/utils/scheduleWindow.ts", import.meta.url),
  "utf8"
);
const { outputText: scheduleWindowOutputText } = ts.transpileModule(
  scheduleWindowSource.replace("@/utils/date", "./date-utils.mjs"),
  {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022
    }
  }
);
const scheduleWindow = await import(
  `data:text/javascript;base64,${Buffer.from(
    scheduleWindowOutputText.replace(
      'from "./date-utils.mjs"',
      `from "data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}"`
    )
  ).toString("base64")}`
);

test("formats API dates as DD/MM/YYYY without timezone shifting", () => {
  assert.equal(dateUtils.formatDate("2026-07-05"), "05/07/2026");
  assert.equal(dateUtils.fromApiDate("2026-12-31"), "31/12/2026");
});

test("parses valid DD/MM/YYYY values strictly", () => {
  assert.ok(dateUtils.parseDisplayDate("29/02/2024"));
  assert.equal(dateUtils.parseDisplayDate("29/02/2025"), null);
  assert.equal(dateUtils.parseDisplayDate("07/22/2026"), null);
});

test("converts display and ISO values to API dates", () => {
  assert.equal(dateUtils.toApiDate("05/07/2026"), "2026-07-05");
  assert.equal(dateUtils.toApiDate("2026-07-05T12:30:00Z"), "2026-07-05");
});

test("formats local date-times and times consistently", () => {
  const value = new Date(2026, 6, 5, 9, 4);
  assert.equal(dateUtils.formatDateTime(value), "05/07/2026 09:04");
  assert.equal(dateUtils.formatTime(value), "09:04");
});

test("uses the current month and visible week as the schedule date range", () => {
  assert.deepEqual(scheduleWindow.scheduleDateRangeQuery(new Date(2026, 5, 26)), {
    date_from: "2026-06-01",
    date_to: "2026-06-30"
  });
  assert.deepEqual(scheduleWindow.scheduleDateRangeQuery(new Date(2026, 5, 1)), {
    date_from: "2026-05-29",
    date_to: "2026-06-30"
  });
  assert.deepEqual(scheduleWindow.scheduleDateRangeQuery(new Date(2026, 5, 30)), {
    date_from: "2026-06-01",
    date_to: "2026-07-03"
  });
});
