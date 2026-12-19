import { fixture } from "./geometry.js"
const duration = 2
import { frames } from "asdtoon"
const scene = fixture()
const get = (id: string) => document.getElementById(id)!
const slider = get("seek") as HTMLInputElement
const loop = get("loop") as HTMLInputElement
const length = duration * scene.fps
slider.max = String(length - 1)
const setIn = get("set-in") as HTMLButtonElement
const setOut = get("set-out") as HTMLButtonElement
let first = 0,
  last = length - 1,
  offset = 0,
  frame = 0,
  start = 0,
  playing = false,
  request = 0
function updateButtons() {
  setIn.disabled = frame > last
  setOut.disabled = frame < first
}
function seek(value: number) {
  frame = Math.max(0, Math.min(length - 1, value))
  updateButtons()
  slider.value = String(frame)
  get("view").innerHTML = scene.renderSVG(frames(frame))
  get("stamp").textContent =
    (frame / scene.fps).toFixed(2) + "s · " + frame + " / " + (length - 1)
}
function setRange(inFrame: number, outFrame: number) {
  toggle(false)
  first = inFrame
  last = outFrame
  get("range").textContent = `In ${first} · Out ${last}`
  updateButtons()
}
setIn.onclick = () => setRange(frame, last)
setOut.onclick = () => setRange(first, frame)
get("clear").onclick = () => setRange(0, length - 1)

function tick(now: number) {
  const elapsed = Math.max(0, now - start)
  const n = offset + Math.floor((elapsed * scene.fps) / 1000)
  const count = last - first + 1
  if (!loop.checked && n >= count - 1) {
    seek(last)
    toggle(false)
    return
  }
  // Show Out before wrapping, even when a slow callback skips past it.
  let next = Math.min(first + n, last)
  if (n >= count && frame === last) {
    next = first
    offset -= n
  }
  if (next !== frame) seek(next)
  request = requestAnimationFrame(tick)
}
function toggle(on: boolean) {
  cancelAnimationFrame(request)
  playing = on
  get("play").textContent = on ? "Pause" : "Play"
  if (on) {
    if (frame < first || frame >= last) seek(first)
    offset = frame - first
    start = performance.now()
    request = requestAnimationFrame(tick)
  }
}
function step(n: number) {
  toggle(false)
  seek(frame + n)
}
loop.onchange = () => {
  if (playing && !loop.checked) {
    if (frame === last) toggle(false)
    else toggle(true)
  }
}
get("play").onclick = () => toggle(!playing)
get("back").onclick = () => step(-1)
get("next").onclick = () => step(1)
slider.oninput = () => {
  toggle(false)
  seek(+slider.value)
}
window.addEventListener("keydown", (e) => {
  if (
    e.key === " " &&
    (e.target === setIn || e.target === setOut || e.target === get("clear"))
  ) return
  if (e.key === " " || e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault()
    if (e.key === " ") toggle(!playing)
    else step(e.key === "ArrowLeft" ? -1 : 1)
  }
})
setRange(0, length - 1)
seek(0)
