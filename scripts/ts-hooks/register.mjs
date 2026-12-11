import { register } from "node:module";
import { config } from "dotenv"; config({ path: ".env.local", quiet: true });
register("./hooks.mjs", import.meta.url);
