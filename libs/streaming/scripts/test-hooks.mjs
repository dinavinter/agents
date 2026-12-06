import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve as pathResolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const srcRoot = pathResolve(dirname(fileURLToPath(import.meta.url)), "../src");

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function typescriptFile(filePath) {
  const withoutJs = filePath.replace(/\.(mjs|js)$/, "");
  const candidates = [
    filePath,
    `${withoutJs}.ts`,
    `${withoutJs}.mts`,
    `${withoutJs}.tsx`,
    join(withoutJs, "index.ts"),
    join(filePath, "index.ts"),
  ];
  return candidates.find((candidate) => isFile(candidate));
}

export async function resolve(specifier, context, nextResolve) {
  let filePath;
  if (specifier.startsWith("@/")) {
    filePath = join(srcRoot, specifier.slice(2));
  } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    const parent = context.parentURL ? fileURLToPath(context.parentURL) : srcRoot;
    filePath = pathResolve(dirname(parent), specifier);
  }

  if (filePath) {
    const tsFile = typescriptFile(filePath);
    if (tsFile) {
      return { url: pathToFileURL(tsFile).href, shortCircuit: true };
    }
  }

  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && (url.endsWith(".ts") || url.endsWith(".mts") || url.endsWith(".tsx"))) {
    const filePath = fileURLToPath(url);
    if (!existsSync(filePath)) {
      return nextLoad(url, context);
    }
    const source = readFileSync(filePath, "utf8");
    const { outputText } = ts.transpileModule(source, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        sourceMap: false,
      },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
