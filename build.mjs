import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const read = (name) => readFileSync(name, "utf8");
const js = (
  await build({
    entryPoints: ["src/main.js"],
    loader: { ".html": "text", ".css": "text" },
    bundle: true,
    minify: true,
    write: false,
    platform: "browser",
    format: "iife",
    target: "es2020",
    legalComments: "inline",
  })
).outputFiles[0].text;
const body = read("src/lab.html")
  .replace("HALL_IMAGE", readFileSync("src/hall.webp").toString("base64"))
  .replace("/* STYLES */", () => read("src/style.css"))
  .replace("/* BUNDLE */", () => js.replace(/<\/script/gi, "<\\/script"));
writeFileSync(
  "index.html",
  body + "\n<!-- Three.js\n" + read("node_modules/three/LICENSE") + "-->\n",
);
