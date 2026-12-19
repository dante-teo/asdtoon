import assert from "node:assert/strict"
import test from "node:test"
import { frames } from "asdtoon"
import { fixture } from "../examples/geometry.js"

test("preview marks inclusive frames, wraps, stops and clears", async (t) => {
  const scene = fixture()
  const controls: Record<string, Partial<HTMLInputElement>> = {}
  const get = (id: string) => controls[id] ??= {}
  let tick: FrameRequestCallback | undefined
  let keydown: (event: Partial<KeyboardEvent>) => void
  t.mock.method(performance, "now", () => 0)
  const browser = {
    document: { getElementById: get },
    window: {
      addEventListener(name: string, listener: typeof keydown) {
        assert.equal(name, "keydown")
        keydown = listener
      },
    },
    requestAnimationFrame(callback: FrameRequestCallback) {
      tick = callback
      return 1
    },
    cancelAnimationFrame() {
      tick = undefined
    },
  }
  for (const [name, value] of Object.entries(browser)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  await import("../examples/player.js")
  function click(id: string) {
    assert.ok(!get(id).disabled)
    const handler = get(id).onclick as () => void
    handler()
  }
  function scrub(frame: number) {
    get("seek").value = String(frame)
    const input = get("seek").oninput as () => void
    input()
  }
  function expectFrame(frame: number) {
    assert.equal(get("seek").value, String(frame))
    assert.equal(get("view").innerHTML, scene.renderSVG(frames(frame)))
  }
  function advance(elapsedFrames: number) {
    assert.ok(tick)
    const callback = tick
    tick = undefined
    callback(((elapsedFrames + 0.1) * 1000) / scene.fps)
  }
  const key = (key: string) => keydown({ key, preventDefault() {} })
  await t.test("Space leaves range button activation to the browser", () => {
    for (const id of ["set-in", "set-out", "clear"]) {
      keydown({
        key: " ",
        target: get(id) as HTMLButtonElement,
        preventDefault() {
          assert.fail(id + " activation cancelled")
        },
      })
      assert.equal(tick, undefined)
    }
  })
  scrub(4)
  click("set-in")
  scrub(5)
  click("set-out")
  get("loop").checked = true
  click("play")
  expectFrame(4)
  // 30 Hz callbacks for a 60 fps scene
  for (const elapsed of [2, 4, 6, 8]) {
    advance(elapsed)
    expectFrame(elapsed % 4 === 2 ? 5 : 4)
  }
  click("clear")
  scrub(4)
  click("set-in")
  key("ArrowLeft")
  assert.equal(get("set-out").disabled, true)
  scrub(6)
  click("set-out")
  assert.equal(get("range").textContent, "In 4 · Out 6")
  key("ArrowRight")
  assert.equal(get("set-in").disabled, true)
  get("loop").checked = true
  key(" ")
  expectFrame(4)
  advance(1)
  expectFrame(5)
  advance(2)
  expectFrame(6)
  advance(3)
  expectFrame(4)
  advance(10)
  expectFrame(6)
  advance(11)
  expectFrame(4)
  advance(12)
  expectFrame(5)
  key(" ")
  get("loop").checked = false
  click("play")
  advance(1)
  expectFrame(6)
  assert.equal(tick, undefined)
  assert.equal(get("play").textContent, "Play")
  click("set-in")
  click("play")
  advance(5)
  expectFrame(6)
  assert.equal(tick, undefined)
  click("clear")
  const last = Number(get("seek").max)
  assert.equal(get("range").textContent, `In 0 · Out ${last}`)
  click("play")
  advance(1)
  expectFrame(7)
  advance(last)
  expectFrame(last)
  click("play")
  expectFrame(0)
})
