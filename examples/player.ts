import { fixture } from "./geometry.js"
const duration = 2
import { frames } from "asdtoon"
const scene = fixture()
const get = (id: string) => document.getElementById(id)!
const slider = get("seek") as HTMLInputElement
const loop = get("loop") as HTMLInputElement
const length = duration * scene.fps
slider.max = String(length - 1)
let frame = 0,
  start = 0,
  playing = false,
  request = 0
function seek(value: number) {
  frame = Math.max(0, Math.min(length - 1, value))
  slider.value = String(frame)
  get("view").innerHTML = scene.renderSVG(frames(frame))
  get("stamp").textContent =
    (frame / scene.fps).toFixed(2) + "s · " + frame + " / " + (length - 1)
}
function tick(now: number) {
  let n = Math.floor(((now - start) * scene.fps) / 1000)
  if (n >= length && !loop.checked) {
    seek(length - 1)
    toggle(false)
    return
  }
  if (n % length !== frame) seek(n % length)
  request = requestAnimationFrame(tick)
}
function toggle(on: boolean) {
  cancelAnimationFrame(request)
  playing = on
  get("play").textContent = on ? "Pause" : "Play"
  if (on) {
    if (frame === length - 1) seek(0)
    start = performance.now() - (1000 * frame) / scene.fps
    request = requestAnimationFrame(tick)
  }
}
function step(n: number) {
  toggle(false)
  seek(frame + n)
}
get("play").onclick = () => toggle(!playing)
get("back").onclick = () => step(-1)
get("next").onclick = () => step(1)
slider.oninput = () => {
  toggle(false)
  seek(+slider.value)
}
window.addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault()
    if (e.key === " ") toggle(!playing)
    else step(e.key === "ArrowLeft" ? -1 : 1)
  }
})
seek(0)
