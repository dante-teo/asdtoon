import {
  createCharacter,
  createScene,
  human,
  clamp,
  spring,
  smooth,
  type Human,
} from "asdtoon"
export const duration = 18
export const designs: Human[] = [
  {
    style: "bob",
    skin: "#f5aa7a",
    hair: "#282441",
    shirt: "#2ba59e",
    pants: "#244866",
    arm: 80,
    head: 1.04,
  },
  {
    style: "quiff",
    skin: "#ffca92",
    hair: "#b5392c",
    shirt: "#ffb731",
    pants: "#9e3535",
    body: 98,
    width: 57,
    arm: 74,
    head: 1.1,
  },
  {
    style: "puffs",
    skin: "#ac5c45",
    hair: "#382237",
    shirt: "#9471cb",
    pants: "#553369",
    body: 136,
    width: 43,
    arm: 79,
    head: 0.89,
    eyes: 0.92,
  },
]
const stage = `<defs><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#9edbd0"/><stop offset="1" stop-color="#e4f2cf"/></linearGradient>
<pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.8" fill="#236b69" opacity=".14"/></pattern></defs>
<rect width="1280" height="720" fill="url(#wall)"/><rect width="1280" height="720" fill="url(#dots)"/>
<g stroke="#3d6769" stroke-width="6"><rect x="900" y="-35" width="440" height="425" rx="12" fill="#fff5cf"/>
<rect x="918" y="-20" width="410" height="390" fill="#80cbe1"/>
<path d="M921 144q40 -4 57 -56q44 -70 105 8q37 -21 58 11l136 12v100H921" fill="#fff8d8" stroke="none"/>
<path d="M922 369V234h55v66h48v-38h120v-82h140v189" fill="#619db0" stroke="none"/>
<path d="M1160 0V368M920 175H1280" stroke-width="12" stroke="#fff6d8"/>
<rect x="880" y="383" width="430" height="20" rx="9" fill="#ffda9c"/>
<rect x="-14" y="45" width="239" height="220" rx="10" fill="#ffdfab"/><rect x="-12" y="60" width="221" height="190" fill="#cb8061"/>
</g>
<g transform="rotate(-7 80 120)"><path d="M10 88h121v106H10Z" fill="#ffefc4"/><path d="M24 170l32 -36 20 14 35 -39m-17 3l18 -5v17" stroke="#eb7757" stroke-width="8" fill="none"/><circle cx="72" cy="92" r="7" fill="#28576a"/></g>
<path d="M126 167l67 8 -8 70 -67 -8Z" fill="#ffd342"/><circle cx="159" cy="174" r="6" fill="#b73b42"/>
<path d="M0 534H1280V720H0" fill="#579b94"/><path d="M0 534H1280" stroke="#366674" stroke-width="9"/>
<g fill="#2a7565" stroke="#234857" stroke-width="5"><path d="M70 500Q-94 329 30 398Q-7 216 84 393Q154 250 128 410Q240 333 96 501Z"/><path d="M86 503L60 350M90 497L112 386" fill="none"/></g>
<rect x="237" y="290" width="302" height="275" rx="62" fill="#317080" stroke="#272741" stroke-width="6"/>
<ellipse cx="1104" cy="650" rx="124" ry="16" fill="#377e7d"/>`
const desk = `<g stroke="#281f39" stroke-width="6"><path d="M-9 473H918V740H-9" fill="#ac4f43"/><path d="M-8 516H916V720H-8" fill="#dd7951"/><path d="M0 535H880V720" fill="none" stroke="#f8a569"/><rect x="-32" y="464" width="968" height="36" rx="12" fill="#ffcc84"/>
<path d="M190 449H447V464H190Z" fill="#555275"/>
<path d="M166 332H352Q361 332 363 345L383 451H192L158 344Q156 332 166 332Z" fill="#514970"/>
<path d="M172 337H348L369 445H201Z" fill="#766e97" stroke="none"/>
<path d="M265 367l9 16 19 3 -14 13 4 17 -18 -9 -16 9 3 -17 -13 -13 18 -3Z" fill="#ffe496" stroke-width="3"/>
<path d="M56 463V417H147V463Z" fill="#fff5d7"/><path d="M49 436H148M48 449H142" stroke-width="4"/>
</g>`
const button = (press: number) => `<g stroke="#291c35" stroke-width="5">
<rect x="526" y="438" width="113" height="24" rx="7" fill="#4c415c"/>
<rect x="540" y="${404 + press * 18}" width="85" height="${38 - press * 18}" rx="17" fill="#c32842"/>
<rect x="540" y="${400 + press * 18}" width="85" height="26" rx="15" fill="#ff414d"/>
<path d="M554 ${411 + press * 18}h22" stroke="#ffd3aa" stroke-width="6"/></g>`
const colors = ["#ff4861", "#ffbd19", "#33cbbc", "#9172fa", "#fff3ae"]
function burst(t: number) {
  if (t <= 0) return ""
  return Array.from({ length: 205 }, (_, i) => {
    const u = Math.max(0, t - (i % 13) * 0.018),
      vx = 590 * Math.sin(i * 87.73),
      vy = 500 + ((i * 317) % 670)
    const x =
      582 +
      vx * (1 - Math.exp(-u * 1.5)) +
      35 * Math.sin(u * 4 + i) * Math.min(1, u)
    const apex = vy / 920,
      v = Math.min(u, apex),
      fall = Math.max(0, u - apex)
    const y =
      404 - vy * v + 460 * v * v + 180 * (fall - (1 - Math.exp(-5 * fall)) / 5)
    return y > 740 || u === 0
      ? ""
      : `<rect transform="translate(${x} ${y}) rotate(${i + u * 238}) scale(${Math.cos(u * 8 + i)} 1)" width="11" height="23" rx="2" fill="${colors[i % 5]}"/>`
  }).join("")
}
export function short(fps = 60) {
  const [a, b, c] = designs.map((h) => createCharacter(human(h), fps))
  a.at(0)
    .pose({ x: 392, y: 452 }, { duration: 0 })
    .idle({ duration })
    .lookAt({ x: 286, y: 405 }, { duration: 0 })
  b.at(0).pose({ x: 774, y: 861 }, { duration: 0 }).idle({ duration })
  c.at(0)
    .pose({ x: 1100, y: 480 }, { duration: 0 })
    .idle({ duration })
    .lookAt(a)
  c.parts.handL = { ...c.parts.handL, z: 20 }
  c.attach(
    "cup",
    "gripL",
    ({ pose: p }) =>
      `<g transform="rotate(${(p.tip ?? 0) - p["armL.angle"] - p["foreL.angle"]}) scale(-1 1) translate(-15 17)" stroke="#291e37" stroke-width="4"><path d="M-6 -27h27q27 17 -2 28h-22" fill="none"/><path d="M-54 -36H0L-5 14Q-27 24 -50 14Z" fill="#fff6cc"/><path d="M-51 -14H-3" stroke="#ff774e" stroke-width="10"/></g>`,
    19,
  )
  c.at(0).pose({ "armL.angle": 27, "foreL.angle": 126 }, { duration: 0 })
  a.at(0).reach(
    "armR",
    (t) => ({ x: 406 + 9 * Math.sin(t * 11), y: 439 + 7 * Math.sin(t * 29) }),
    { duration: 0 },
  )
  a.at(0).reach("armL", { x: 295, y: 433 }, { duration: 0 })
  a.track.procedural(
    0,
    (u) => ({ "head.angle": 1.6 * Math.sin(u * 34) * Math.sin(Math.PI * u) }),
    { duration: 4.2 },
  )
  a.at(1.2).blink()
  b.at(2)
    .pose({ y: 452 }, { duration: 0.78, ease: spring(5, 9) })
    .expression("happy")
    .lookAt(a)
  b.at(2.45).wave("R", { duration: 1.45 }).pose({ open: 0.69 })
  c.at(2.35).blink().lookAt(b).expression("surprised")
  a.at(3.42)
    .release("armR", { duration: 0.24 })
    .pose({ "armR.angle": -22, "foreR.angle": 82 }, { duration: 0.24 })
  a.at(3.66).lookAt(b).after(0.27).expression("confused", { duration: 0.65 })
  b.at(4.18)
    .lookAt({ x: 582, y: 400 })
    .tiltHead(-12)
    .pose({ "armL.angle": -15 }, { duration: 0.22 })
  b.at(4.43).pointAt({ x: 628, y: 360 }, "L", { duration: 0.47 }).nod()
  b.at(5.2).lookAt(a).nod({ intensity: 1.3 })
  a.at(5.4).lookAt({ x: 582, y: 409 }).after(0.42).blink().after(0.33).blink()
  a.at(6.5).lookAt(b).expression("annoyed", { duration: 1.3 })
  c.at(5.1).lookAt({ x: 582, y: 400 }).expression("confused").tiltHead(-6)
  b.at(6.45).pose({ open: 0 }).tiltHead(-3)
  a.at(7.92).shake().after(0.88).expression("deadpan")
  b.at(8.55).expression("sad").lower("L", { duration: 0.6 }).tiltHead(8)
  c.at(8.75).blink().lookAt(a).expression("embarrassed")
  b.at(9.65).lookAt({ x: 582, y: 400 }).expression("happy").tiltHead(-15)
  b.at(10.04).reach("armL", { x: 624, y: 347 }, { duration: 0.55 })
  a.at(10.49)
    .lookAt({ x: 582, y: 400 })
    .expression("surprised", { duration: 0.21 })
  b.at(10.75).reach("armL", { x: 606, y: 390 }, { duration: 0.23 })
  b.at(11.07)
    .lower("L")
    .expression("surprised")
    .pose({ y: 481 }, { duration: 0.26 })
    .after(0.27)
    .pose({ y: 452 }, { duration: 0.68, ease: spring() })
  for (const actor of [a, b, c]) {
    actor
      .at(11)
      .blink({ duration: 0.48 })
      .nod({ duration: 0.48, intensity: 1.5 })
    actor.at(11.15).lookAt({ x: 552, y: -160 })
  }
  c.at(11)
    .expression("surprised")
    .pose({ "foreL.angle": 133, tip: -7 }, { duration: 0.28, ease: spring() })
  a.at(11.3).expression("angry").tiltHead(-7)
  b.at(12.4).expression("happy").pose({ open: 0.84 }).nod()
  a.at(13.25).lookAt(b).expression("deadpan", { duration: 0.82 }).tiltHead(0)
  b.at(14.15)
    .lookAt(a)
    .after(0.35)
    .expression("embarrassed", { duration: 0.65 })
  c.at(13.5)
    .lookAt(a)
    .after(0.55)
    .lookAt(b)
    .expression("embarrassed")
    .after(0.8)
    .blink()
  c.at(15.25).pose(
    { "armL.angle": 47, "foreL.angle": 154, tip: -14, "head.angle": 8 },
    { duration: 0.75 },
  )
  b.at(15.7)
    .shrug({ intensity: 0.58 })
    .after(1.08)
    .pose({ y: 861 }, { duration: 0.91 })
  a.at(16.72).blink({ duration: 0.38 }).after(0.5).lookAt({ x: 774, y: 560 })
  a.attach(
    "scrap",
    "head",
    ({ time }) =>
      time < 12.56
        ? ""
        : '<path transform="translate(0 ' +
          -120 * (1 - smooth(clamp((time - 12.56) / 0.64))) +
          ')" d="M-36 -163l33 15 -9 18 -34 -15Z" fill="#ffbe17" stroke="#341d35" stroke-width="3"/>',
    18,
  )
  const press = (t: number) =>
    smooth(clamp((t - 10.87) * 9)) - smooth(clamp((t - 11.1) * 5))
  return createScene({ width: 1280, height: 720, fps }).add(
    stage,
    c,
    a,
    ({ time }) => button(press(time)),
    b,
    desk,
    ({ time }) => burst(time - 11),
  )
}
