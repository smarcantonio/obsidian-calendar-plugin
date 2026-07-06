import svelte from "rollup-plugin-svelte";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import autoPreprocess from "svelte-preprocess";
import { fileURLToPath } from "url";
import path from "path";

import pkg from "./package.json" with { type: "json" };

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default {
  input: path.join(dirname, "src/index.ts"),
  output: [
    {
      file: path.join(dirname, pkg.module),
      format: "es",
      name: "obsidian-calendar-ui",
    },
    {
      file: path.join(dirname, pkg.main),
      format: "cjs",
      name: "obsidian-calendar-ui",
    },
  ],
  external: ["obsidian"],
  plugins: [
    svelte({
      emitCss: false,
      preprocess: autoPreprocess(),
      compilerOptions: {
        runes: false,
        compatibility: {
          componentApi: 4,
        },
      },
    }),
    typescript({ tsconfig: path.join(dirname, "tsconfig.json") }),
    resolve({
      browser: true,
      dedupe: ["svelte"],
    }),
    commonjs({
      include: /node_modules/,
    }),
  ],
};
