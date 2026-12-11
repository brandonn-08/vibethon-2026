// Permite correr con Node los módulos de src/ (alias "@/" e imports sin extensión).
import { pathToFileURL } from "node:url";
import { resolve as r } from "node:path";
const SRC = pathToFileURL(r("src") + "/").href;
export async function resolve(spec, ctx, next) {
  if (spec.startsWith("@/")) spec = SRC + spec.slice(2);
  try { return await next(spec, ctx); } catch (e) {
    if ((spec.startsWith(".") || spec.startsWith("file:")) && !/\.[cm]?[jt]sx?$/.test(spec)) {
      for (const ext of [".ts", ".tsx", "/index.ts"]) { try { return await next(spec + ext, ctx); } catch {} }
    }
    throw e;
  }
}
