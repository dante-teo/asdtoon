import type { Design, Part, Side, Art } from "./index.js"
import { clamp } from "./time.js"
export interface Human {
  skin?: string
  hair?: string
  shirt?: string
  pants?: string
  shoes?: string
  ink?: string
  stroke?: number
  head?: number
  body?: number
  arm?: number
  leg?: number
  width?: number
  style?: "bob" | "quiff" | "puffs"
  eyes?: number
}
export function human(h: Human = {}): Design {
  const {
    skin = "#ffb88f",
    hair = "#36243b",
    shirt = "#f58050",
    pants = "#34405a",
    shoes = "#fffcde",
    ink = "#261c36",
    stroke = 4,
    head = 1,
    body = 105,
    arm = 66,
    leg = 76,
    width = 50,
    style = "quiff",
    eyes = 1,
  } = h
  const bob = style === "bob",
    puff = style === "puffs"
  const line = (fill: string, w = stroke, color = ink) =>
    ' fill="' + fill + '" stroke="' + color + '" stroke-width="' + w + '"'
  const path = (d: string, fill = "none", w = stroke, c = ink) =>
    '<path d="' + d + '"' + line(fill, w, c) + "/>"
  const oval = (x: number, y: number, a: number, b: number, f: string, w = 0) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    a +
    '" ry="' +
    b +
    '"' +
    line(f, w) +
    "/>"
  const group = (x: number, y: number, svg: string, sx = 1, sy = sx) =>
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    sx +
    " " +
    sy +
    ')">' +
    svg +
    "</g>"
  const bones: Design["bones"] = {
    torso: {},
    head: { parent: "torso", y: -body, scale: head },
  }
  const sockets: NonNullable<Design["sockets"]> = {
    face: { bone: "head", point: { x: 0, y: -56 } },
  }
  const chains: NonNullable<Design["chains"]> = {}
  const parts: Record<string, Part> = {}
  const add = (name: string, bone: string, z: number, art: Art) =>
    (parts[name] = { bone, z, art })
  const shade = "#201732"
  const shadow = (svg: string) => '<g opacity=".15">' + svg + "</g>"
  const w = width,
    b = body
  add(
    "shirt",
    "torso",
    4,
    path(
      `M-${w} 10 Q-${w + 3} ${-b * 0.64} ${-w + 7} ${-b + 22} Q0 ${-b - 9} ${w - 7} ${-b + 22} Q${w + 3} ${-b * 0.64} ${w} 10 Q0 22 -${w} 10Z`,
      shirt,
    ) +
      shadow(
        path(
          `M-${w - 2} -8 Q0 8 ${w - 2} -10 L${w - 2} 9 Q0 19 -${w - 2} 9Z`,
          shade,
          0,
        ),
      ),
  )
  add(
    "neck",
    "torso",
    5,
    group(
      0,
      -b,
      path("M-18 -18 L-18 14 Q0 45 18 14 V-18Z", skin) +
        shadow(path("M-16 0V12L16 18V0Z", shade, 0)),
    ),
  )
  add(
    "clothes",
    "torso",
    6,
    group(
      0,
      -b,
      bob
        ? path(
            "M-22 8L0 29L-21 43L-34 18Z M22 8L0 29L21 43L34 18Z",
            "#fff4cf",
            3,
          ) +
            path("M0 30V" + (b + 10), "none", 2) +
            [47, 67, 87].map((y) => oval(9, y, 3, 3, ink)).join("")
        : puff
          ? path(
              "M-32 17Q-10 57 32 17Q28 57 -7 48Q-32 42 -32 17Z",
              "#fbb743",
              3,
            ) + path("M-22 40L-30 72L-11 64L-9 44Z", "#ff8841", 3)
          : path("M-38 20Q0 40 38 20L31 42Q0 53 -31 42Z", pants, 3) +
            path("M-14 43V68M14 43V61", "none", 4, "#fff9dc") +
            path("M-21 80H21L31 96H-31Z", shirt, 2),
    ),
  )
  for (const side of ["L", "R"] as Side[]) {
    const s = side === "L" ? -1 : 1
    const bone = (
      name: string,
      parent: string,
      x: number,
      y: number,
      angle = 0,
    ) => (bones[name + side] = { parent, x, y, angle })
    bone("leg", "torso", s * w * 0.49, 1, -s * 4)
    bone("shin", "leg" + side, 0, leg, s * 3)
    bone("foot", "shin" + side, 0, leg)
    bone("arm", "torso", s * (w - 6), -b + 32, -s * 14)
    bone("fore", "arm" + side, 0, arm, s * 9)
    bone("hand", "fore" + side, 0, arm)
    sockets["grip" + side] = { bone: "hand" + side, point: { x: 0, y: 13 } }
    for (const [u, l, e] of [
      ["leg", "shin", "foot"],
      ["arm", "fore", "hand"],
    ])
      chains[u + side] = {
        upper: u + side,
        lower: l + side,
        end: e + side,
        bend: u === "arm" ? (s as 1 | -1) : (-s as 1 | -1),
      }
    const limb = (
      name: string,
      len: number,
      r: number,
      color: string,
      z: number,
    ) => {
      const n = name + side,
        d = "M0 0V" + len
      add(n + "Line", n, z, path(d, "none", 2 * r + 2 * stroke))
      add(n, n, z + 0.1, path(d, "none", 2 * r, color))
    }
    limb("leg", leg, w * 0.34, pants, 1)
    limb("shin", leg, w * 0.34, pants, 1)
    add(
      "foot" + side,
      "foot" + side,
      2,
      group(
        0,
        0,
        path("M-17 -8Q0 -14 16 -6Q42 -6 39 14Q13 21 -18 16Z", shoes) +
          path("M-16 9Q10 13 37 8M14 -5L10 1M22 -4L19 2", "none", 2),
        s,
        1,
      ),
    )
    limb("arm", arm, 15, shirt, 3)
    limb("fore", arm, 13, bob ? skin : shirt, 7)
    add(
      "cuff" + side,
      "fore" + side,
      7.5,
      group(
        0,
        bob ? 4 : arm - 10,
        path("M-16 -6Q0 -2 16 -6V7Q0 12 -16 7Z", bob ? "#fff4cf" : shirt, 3),
      ),
    )
    add("hand" + side, "hand" + side, 8, ({ pose: p }) =>
      group(
        0,
        0,
        path(
          "M-12 -4 Q2 -10 12 -4 C19 4 21 25 9 29 Q-6 35 -13 23 Q-28 14 -12 -4Z",
          skin,
        ) +
          path("M-13 22Q-8 21 -9 13M7 29V23", "none", 2.5) +
          group(
            5,
            20,
            path("M0 0Q-1 42 12 19L11 -6", skin, 3),
            1,
            clamp(p["point" + side] ?? 0),
          ),
        s,
        1,
      ),
    )
  }
  add(
    "backHair",
    "head",
    9,
    bob
      ? path(
          "M-83 -100 Q-90 -30 -103 4 Q-38 31 0 8 Q40 31 102 3 Q90 -38 84 -105Z",
          hair,
        )
      : puff
        ? [-1, 1]
            .map((s) =>
              group(
                84 * s,
                -125,
                path(
                  "M-23 -29 C-12 -72 41 -64 44 -39 C79 -38 77 6 58 12 C69 42 20 59 9 41 C-26 56 -52 23 -37 4 Q-58 -23 -23 -29Z",
                  hair,
                ) + path("M0 -31 Q13 -46 29 -34", "none", 6, "#ffffff33"),
                s,
                1,
              ),
            )
            .join("")
        : "",
  )
  const jaw = bob
    ? "M-78 -79C-83 -10 -53 6 0 5Q82 9 78 -79"
    : puff
      ? "M-75 -78 C-104 -31 -60 6 0 6 C60 6 104 -31 75 -78"
      : "M-76 -78 Q-76 9 -12 5 C43 8 83 0 76 -78"
  add(
    "head",
    "head",
    10,
    oval(0, -78, 80, 75, skin, stroke) +
      [-1, 1]
        .map(
          (s) =>
            oval(s * 77, -44, 16, 18, skin, stroke) +
            path("M" + s * 77 + " -40q0 -9 " + s * 7 + " -7", "none", 3),
        )
        .join("") +
      path(jaw + " Q0 -193 -78 -79Z", skin, 0) +
      path(jaw) +
      shadow(path("M-65 -93 Q-18 -60 66 -100L50 -123Z", shade, 0)),
  )
  add(
    "hair",
    "head",
    11,
    path(
      bob
        ? "M-80 -42 C-110 -115 -71 -168 -13 -165 C58 -179 106 -111 79 -46 L65 -95 L29 -87 L16 -109 L18 -86 Q-28 -80 -63 -93Z"
        : puff
          ? "M-79 -49 C-101 -88 -88 -148 -44 -144 Q-11 -182 28 -152 Q89 -151 86 -93L77 -54 L65 -89 Q30 -70 -3 -107 Q-33 -74 -66 -92Z"
          : "M-79 -50 Q-100 -84 -75 -116 Q-110 -147 -77 -170 Q-48 -141 -17 -166 C53 -212 114 -154 72 -119 Q104 -95 76 -50 L62 -103 C22 -79 -21 -85 -46 -103 L-61 -83 L-65 -52Z",
      hair,
    ) +
      path(
        bob
          ? "M-64 -121Q-55 -138 -37 -141M-25 -144L-18 -145"
          : puff
            ? "M-61 -118Q-52 -129 -39 -127"
            : "M-39 -135C-6 -129 19 -172 49 -150",
        "none",
        7,
        "#ffffff38",
      ),
  )
  for (const s of [-1, 1]) {
    const side = s < 0 ? "L" : "R",
      eye = "eye" + side
    bones[eye] = { parent: "head", x: s * (bob ? 34 : 32), y: -55 }
    const height = (p: Record<string, number>) =>
      clamp((1 - p.squint + p.wide) * (1 - clamp(p.blink ?? 0)), 0, 1.45) * eyes
    add(eye, eye, 12, ({ pose: p }) =>
      height(p) < 0.12
        ? path("M-15 0Q0 5 15 0")
        : group(
            0,
            0,
            oval(0, 0, 16, 20, "#fffaf0", 3) +
              (bob || puff
                ? path("M" + s * 10 + " -15l" + s * 8 + " -4", "none", 3)
                : ""),
            1,
            height(p),
          ),
    )
    add("pupil" + side, eye, 13, ({ pose: p }) =>
      height(p) < 0.12
        ? ""
        : group(
            0,
            0,
            group(
              clamp(p.gazeX ?? 0, -1, 1) * 7 - s * 2,
              clamp(p.gazeY ?? 0, -1, 1) * 7,
              oval(0, 0, 7, 11, ink) + oval(-2, -5, 2.6, 3, "white"),
            ),
            1,
            height(p),
          ),
    )
    add("brow" + side, eye, 14, ({ pose: p }) =>
      group(
        0,
        -27 + p.brow + s * p.asym * 8,
        path(
          `M-15 ${s * p.slope * 7} Q0 -6 15 ${-s * p.slope * 7}`,
          "none",
          bob ? 4 : puff ? 5 : 8,
        ),
        1,
        1,
      ),
    )
    add(
      "cheek" + side,
      eye,
      12,
      ({ pose: p }) =>
        '<g opacity="' +
        clamp(0.3 + p.blush * 0.7) +
        '">' +
        oval(s * 19, 24, 13, 6, "#e85c51") +
        "</g>" +
        (puff ? oval(48 * s, 28, 7, 9, "#ffd04f", 3) : ""),
    )
  }
  add(
    "nose",
    "head",
    13,
    path(
      bob
        ? "M-1 -48l-5 9l7 2"
        : puff
          ? "M-6 -39Q0 -44 6 -39"
          : "M-2 -54 Q13 -42 5 -38 L-3 -38",
      "none",
      3,
    ),
  )
  add("mouth", "head", 15, ({ pose: p }) => {
    const a = clamp(p.open),
      x = 13 + 6 * p.smile - 4 * a,
      y = p.smile * 16
    return group(
      p.asym * 10,
      -23 - y * 0.2,
      path(
        `M-${x} 0 Q0 ${y - a * 13} ${x} 0 Q0 ${y + a * 27} -${x} 0Z`,
        ink,
        3,
      ) +
        (a > 0.48 ? oval(0, y * 0.5 + a * 6, x * 0.53, a * 4, "#ff7877") : ""),
    )
  })
  return { bones, parts, chains, sockets }
}
