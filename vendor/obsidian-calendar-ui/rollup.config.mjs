import svelte from "rollup-plugin-svelte";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import autoPreprocess from "svelte-preprocess";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default {
  input: join(__dirname, "src/index.ts"),
  output: [
    {
      file: join(__dirname, "index.mjs"),
      format: "es",
      name: "obsidian-calendar-ui",
    },
    {
      file: join(__dirname, "index.js"),
      format: "cjs",
      name: "obsidian-calendar-ui",
    },
  ],
  external: ["obsidian"],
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
      compilerOptions: {},
    }),
    typescript({
      tsconfig: join(__dirname, "tsconfig.json"),
      exclude: [
        "**/src/__tests__/**",
        "**/src/testUtils/**",
        "**/src/__mocks__/**",
      ],
      sourceMap: false,
    }),
    resolve({
      browser: true,
      dedupe: ["svelte"],
    }),
    commonjs({
      include: /node_modules/,
    }),
  ],
};
