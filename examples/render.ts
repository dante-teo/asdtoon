import { Resvg } from "@resvg/resvg-js"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdirSync, writeFileSync } from "node:fs"
import { short, duration } from "./short.js"
import { frames } from "asdtoon"
import { writeFrame } from "asdtoon/node"
mkdirSync("output", { recursive: true })
const scene = short()
await writeFrame(scene, "output/poster.svg", 6.9)
const moments = [1, 3, 4.95, 6.9, 8.2, 9.2, 10.6, 11, 11.65, 12.8, 14.9, 16.3]
const sheet =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1080">' +
  moments
    .map(
      (t, i) =>
        '<g transform="translate(' +
        (i % 3) * 480 +
        " " +
        Math.floor(i / 3) * 270 +
        ')">' +
        scene
          .renderSVG(t, { width: 480, height: 270 })
          .replaceAll("asd", "frame" + i + "asd") +
        "</g>",
    )
    .join("") +
  "</svg>"
const raster = (svg: string) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render()
writeFileSync("output/contact.png", raster(sheet).asPng())
if (!process.argv.includes("--sheet")) {
  const ff = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      "1280x720",
      "-r",
      "60",
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "output/button.mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  )
  const close = once(ff, "close")
  for (let i = 0; i < duration * 60; i++) {
    if (!ff.stdin.write(raster(scene.renderSVG(frames(i))).pixels))
      await once(ff.stdin, "drain")
  }
  ff.stdin.end()
  if ((await close)[0]) throw Error("Encoding failed")
}
