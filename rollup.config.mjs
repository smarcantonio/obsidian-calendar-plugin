import svelte from "rollup-plugin-svelte";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import autoPreprocess from "svelte-preprocess";
import { env } from "process";

export default {
  input: "src/main.ts",
  output: {
    format: "cjs",
    file: "main.js",
    exports: "default",
  },
  external: ["obsidian", "fs", "os", "path"],
  onwarn(warning, warn) {
    if (warning.code === "CIRCULAR_DEPENDENCY") {
      return;
    }

    warn(warning);
  },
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
    typescript({ sourceMap: env.env === "DEV", noEmitOnError: false }),
    resolve({
      browser: true,
      dedupe: ["svelte"],
      exportConditions: ["svelte"],
    }),
    commonjs({
      include: "node_modules/**",
    }),
  ],
};
