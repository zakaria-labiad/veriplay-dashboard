import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import ts from "typescript";

const source = await readFile(
  new URL("../src/utils/attendanceWindows.ts", import.meta.url),
  "utf8"
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022
  }
});
const attendanceWindows = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const buffer = 10;

const match = {
  date: "2026-06-22",
  start_time: "17:00:00",
  end_time: "19:00:00",
  windows: {
    start: { opens: -buffer, closes: buffer },
    middle: { opens: 50, closes: 70 },
    end: { opens: -buffer, closes: buffer }
  }
};

test("missed start does not block middle attendance", () => {
  const now = new Date(2026, 5, 22, 18, 0);
  const attendance = { start: null, middle: null, end: null };

  assert.equal(
    attendanceWindows.getAttendanceStepStatus({ match, step: "middle", now, attendance }),
    "open"
  );
  assert.equal(attendanceWindows.getNextActionableStep({ match, now, attendance }), "middle");
});

test("missed middle advances to the end timer", () => {
  const now = new Date(2026, 5, 22, 18, 11);
  const attendance = { start: null, middle: null, end: null };

  assert.equal(
    attendanceWindows.getAttendanceStepStatus({ match, step: "middle", now, attendance }),
    "missed"
  );
  assert.equal(attendanceWindows.getNextActionableStep({ match, now, attendance }), "end");
});
