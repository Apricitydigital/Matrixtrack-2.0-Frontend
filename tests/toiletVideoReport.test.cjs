const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

for (const extension of [".ts", ".tsx"]) {
  require.extensions[extension] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText;
    return module._compile(output, filename);
  };
}

test("mapReport preserves toilet videoEvidence and ToiletVideoEvidence renders video + AI findings", () => {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { mapReport } = require("../src/services/adapters.ts");
  const { ToiletVideoEvidence } = require("../src/components/reports/ToiletVideoEvidence.tsx");

  const videoEvidence = {
    url: "https://cdn.example.test/modules/TOILET/videos/clip.mp4",
    durationSeconds: 18.4,
    analyzedAt: "2026-12-08T10:00:00.000Z",
    model: "gpt-4o-mini",
    analysis: {
      isToilet: true,
      confidence: 0.92,
      cleanliness: "ISSUES_FOUND",
      summary: "Toilet interior verified, but floor has litter and tap is leaking.",
      issues: ["Litter on floor", "Leaking tap"],
    },
  };

  const report = mapReport(
    {
      id: "rep-1",
      cityId: "city-1",
      toiletId: "t-1",
      toiletName: "Public Toilet 1",
      status: "SUBMITTED",
      createdAt: "2026-12-08T10:05:00.000Z",
      videoEvidence,
      answers: [],
    },
    "toilets",
    "city-1",
    []
  );

  assert.deepEqual(report.videoEvidence, videoEvidence);

  const html = renderToStaticMarkup(React.createElement(ToiletVideoEvidence, { evidence: report.videoEvidence }));
  assert.match(html, /Toilet video · 19 sec/);
  assert.match(html, /AI: Issues found/);
  assert.match(html, /https:\/\/cdn\.example\.test\/modules\/TOILET\/videos\/clip\.mp4/);
  assert.match(html, /Litter on floor/);
  assert.match(html, /Leaking tap/);
  assert.match(html, /Final decision remains with QC/);

  const emptyHtml = renderToStaticMarkup(React.createElement(ToiletVideoEvidence, { evidence: undefined }));
  assert.equal(emptyHtml, "");
});
