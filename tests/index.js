const load = module.require.bind(module);
const assert = load("node:assert/strict");
const { readFileSync } = load("node:fs");
const { test } = load("node:test");
const ts = load("typescript");

// Transpile TypeScript in memory so the tests exercise the same source as the app.
const previousHook = require.extensions[".ts"];
require.extensions[".ts"] = (module, filename) => {
  const source = readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: filename,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  module._compile(outputText, filename);
};

try {
  const context = { assert, load, test };
  load("./dates-seed.test.js")(context);
  load("./rota-coverage.test.js")(context);
  load("./persistence.test.js")(context);
  load("./category-form.test.js")(context);
  load("./person-form.test.js")(context);
} finally {
  if (previousHook) require.extensions[".ts"] = previousHook;
  else delete require.extensions[".ts"];
}
