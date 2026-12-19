import { build } from "esbuild"
import { mkdirSync, writeFileSync } from "node:fs"
const js = await build({
  entryPoints: ["examples/player.ts"],
  bundle: true,
  write: false,
  minify: true,
})
mkdirSync("output", { recursive: true })
writeFileSync(
  "output/preview.html",
  `<!doctype html><meta charset="utf-8"><title>Joint fixture · asdtoon</title>
<style>
body{background:#191728;color:#fff6de;font:16px system-ui;margin:3vh auto;width:min(94vw,142vh)}
header,footer{display:flex;align-items:center;gap:12px;margin:16px 0}
span{margin-left:auto;font-variant-numeric:tabular-nums}
button{padding:10px 18px;background:#39354d;border:none;border-radius:10px;color:inherit;font:inherit;cursor:pointer}
button:disabled{opacity:.45;cursor:default}button:enabled:hover,#play{background:#ffbd4b;color:#191728}svg{width:100%;height:auto;border-radius:16px;display:block}input{accent-color:#ffbd4b}#seek{flex:1;min-width:40px}
</style>
<header><b>JOINT FIXTURE</b> / asdtoon <span id="stamp"></span></header>
<div id="view"></div>
<footer><button id="play">Play</button><button id="back">−1</button><button id="next">+1</button><input type="range" id="seek" aria-label="Frame" value="0" min="0"><label><input id="loop" type="checkbox" checked>Loop</label></footer>
<footer style="flex-wrap:wrap"><button id="set-in">Set In</button><button id="set-out">Set Out</button><button id="clear">Clear Range</button><span id="range" aria-live="polite"></span></footer>
<script>${js.outputFiles[0].text}</script>`,
)
console.log(
  "Open output/preview.html in a browser. Space plays or pauses. Arrows step.",
)
