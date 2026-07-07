const svelte = require("rollup-plugin-svelte");
const resolve = require("@rollup/plugin-node-resolve");
const commonjs = require("@rollup/plugin-commonjs");
const typescript = require("@rollup/plugin-typescript");
const autoPreprocess = require("svelte-preprocess");
const path = require("path");

const pkg = require("./package.json");

module.exports = {
  input: path.join(__dirname, "src/index.ts"),
  output: [
    {
      file: path.join(__dirname, pkg.module),
      format: "es",
      name: "obsidian-calendar-ui",
    },
    {
      file: path.join(__dirname, pkg.main),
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
      compilerOptions: {
        runes: false,
        compatibility: {
          componentApi: 4,
        },
      },
    }),
    typescript({
      tsconfig: path.join(__dirname, "tsconfig.json"),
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
