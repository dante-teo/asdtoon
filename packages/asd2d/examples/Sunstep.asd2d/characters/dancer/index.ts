import { turnBody, type Point } from "../../asd2d.ts";
const ink = "#232039",
  skin = "#ffbb96",
  light = "#ffceab",
  shade = "#dd7664";
const group = (transform: string, content: string) =>
  `<g transform="${transform}">${content}</g>`;
const path = (fill: string, d: string, stroke = "none", width = 2) =>
  `<path fill="${fill}" stroke="${stroke}" stroke-width="${width}" d="${d}"/>`;
const line = (d: string, color = ink, width = 2) =>
  path("none", d, color, width);
const dot = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const sides = (draw: (side: number) => string) =>
  [-1, 1].map((s) => group("scale(" + s + " 1)", draw(s))).join("");
export type Pose = {
  lean: number;
  kick: number;
  toe: number[];
  contact: number[];
  reach: number[];
  yaw: number;
  hips: number;
  gaze: number;
  flare: number;
  roll: number;
  turn: number;
  tilt: number;
  swing: number;
  blink: boolean;
  smile: number;
  arms: number[];
  feet: number[];
};

function head(p: Pose) {
  const profile = Math.min(1, Math.max(0, (Math.abs(p.turn) - 0.7) / 0.29));
  const face = group(
    `translate(${(22 + profile * 17) * p.turn} 0)`,
    sides((s) =>
      group(
        `translate(${24 - profile * 9} 1) scale(${(1 - s * p.turn * 0.33) * (s * p.turn > 0 ? 1 - profile * 0.99 : 1 - profile * 0.3)} 1)`,
        line("M-11-14 Q0-21 12-16", ink, 3) +
          (p.blink
            ? line("M-11 3 Q0-4 13 2", ink, 3)
            : path("#fff8ec", "M-12 3Q-6-10 12-4Q10 10-2 10Q-10 10-12 3") +
              dot(-2, 2, 7.7, ink) +
              dot(-2, 5, 4, "#a24c3a") +
              dot(-2, 1, 4, ink) +
              dot(-5, -1, 2.6, "white") +
              path(ink, "M-13 4Q-7-10 9-7L17-10 13-4 16-5 10 1Q6-9-13 4")) +
          line("M1 15l-2 3m8-3-2 3m8-3-2 3", "#f28273", 2),
      ),
    ) +
      line("M-1 9l-2 5 4 1", shade, 1.6) +
      group(
        `translate(0 26) scale(1 ${p.smile})`,
        path("#962e42", "M-12-2Q0 1 12-3 Q1 17-12-2Z") +
          path("#fffcf0", "M-11-2Q0 0 11-3Q2 4-9 1"),
      ),
  );
  const cap = path(ink, "M-68 8C-83-101 78-112 69 6Q64 53 0 53T-68 8");
  const locks = sides((s) => {
    const drift = p.swing * s,
      tip = 77 + drift * 0.75 + p.flare * 0.72;
    const h = 42 - p.flare * 0.75 - drift * 0.34;
    return (
      path(
        ink,
        `M20-56Q67-62 72-5 Q${73 + drift} ${h} ${tip + 10} ${h - 10} L${tip - 6} ${h + 3} L${tip + 5} ${h + 2} Q${tip - 18} ${h + 20} 22 54 L10 43 1 55 -6 45Z`,
      ) +
      line(`M63-29Q68 ${h + 5} ${tip + 13} ${h - 5}`, ink, 3) +
      line(`M62-18Q66 ${h} ${tip - 6} ${h - 2}`, "#494566", 3)
    );
  });
  const back = Math.cos(p.gaze);
  const veil = Math.max(0, Math.min(1, (0.43 - back) * 1.3));
  const cover = group(
    `scale(${p.turn < 0 ? -1 : 1} 1)`,
    path(
      ink,
      `M-65-23 Q-28-58 ${-51 + veil * 117} -36 Q${-56 + veil * 153} 2 ${-54 + veil * 98} 38 Q${-48 + veil * 79} 56 -7 52 L-29 56 -61 29Z`,
    ) + line(`M-49-33 Q-58 13 ${-57 + veil * 53} 40`, "#38354e", 4),
  );
  return group(
    `translate(0 -224) rotate(${p.tilt})`,
    cap +
      locks +
      (veil < 1
        ? sides(() => dot(53, 8, 12, skin) + dot(59, 21, 5, "#ffdf66")) +
          path(
            light,
            "M-55-27Q-58 17-37 31 Q-10 51 0 49Q15 49 39 30Q57 16 55-31Z",
            ink,
            2.5,
          ) +
          path(
            skin,
            "M-54-25L49-31 49-10 17-15-8-9-2-19-47-6Q-47 23-21 41Q-56 27-54-25",
          ) +
          (profile > 0.1
            ? group(
                `scale(${Math.sign(p.turn)} 1)`,
                path(
                  light,
                  `M43-16Q53-5 ${51 + profile * 10} 11L49 16Q44 38 17 42`,
                  ink,
                  2,
                ),
              )
            : "") +
          face +
          (veil > 0 ? cover : "")
        : path(ink, "M-69-8Q-71 59 0 56Q72 62 69-8Z")) +
      group(
        `translate(${p.turn * 7} 0) rotate(${-p.swing * 0.19} 0 -49)`,
        path(
          ink,
          "M-48 33Q-83-11-55-51Q-30-82 5-76Q53-76 66-33Q73 9 45 36Q60-4 29-29L36-11Q15-18 8-40L10-14-9-12-7-36Q-15-14-42-9L-28-30Q-53-11-48 33",
        ) +
          path(
            "#494566",
            "M-61-19Q-52-56-16-62L-32-53Q15-74 48-41L31-47 44-35Q7-53-11-41L-8-47-44-28-38-38Z",
          ) +
          line("M-48-37l12-7m6-2 8-3M24-49l9 4", "#93809a", 3) +
          line("M-16-42Q-20-15-32-7M21-41Q29-16 49-12", ink, 2),
      ),
  );
}

function arm(
  a: number,
  b: number,
  watch: boolean,
  anchor: number,
  reach: number,
  rise: number,
) {
  const fore = group(
    `translate(0 ${79 * reach}) rotate(${a - b}) scale(${1 + (1 - reach) * 0.35} ${0.35 + 0.65 * reach})`,
    path(
      light,
      "M-13-3Q-13 32-8 71L-12 81Q-14 91-9 94L-6 87-4 105Q0 110 2 104Q6 109 8 102L12 93Q15 82 8 71L13 5Q11-15 0-14Q-12-14-13-3Z",
      ink,
      2.6,
    ) +
      line("M2 104l1-13m5 10 1-10", shade, 1.4) +
      (watch
        ? path(ink, "M-10 56H10V68H-10Z") +
          dot(3, 62, 8, "#464058") +
          dot(3, 62, 5, "#9ad2cf")
        : line("M-9 63Q0 66 9 63", "#fff5c6", 4)),
  );
  return group(
    `translate(${anchor} ${-135 + rise}) rotate(${-a})`,
    group(
      `scale(1 ${reach})`,
      path(skin, "M-16 0C-16-23 18-24 17 3L13 79Q0 104-13 79Z", ink, 2.7) +
        line("M10 3L8 49", light, 6),
    ) +
      fore +
      dot(0, 79 * reach, 11, light),
  );
}

function leg(p: Pose, s: number) {
  const j = s + 1,
    side = Math.sin(p.hips),
    back = Math.cos(p.hips) < 0;
  const hip = s * 27 * Math.cos(p.hips);
  const ankle = p.feet[j],
    lift = p.feet[j + 1],
    y = 222 - lift;
  const bend = Math.sqrt(
    Math.max(0, 114 ** 2 - ((ankle - hip) ** 2 + y * y) / 4),
  );
  const k = (hip + ankle) / 2 + p.feet[4 + j / 2] + side * bend * 0.31;
  const m = y * 0.5 - Math.max(0, lift - 40) * 0.48;
  const direction = Math.tanh(2.2 * side + s * 0.95 * Math.cos(p.hips));
  const toe =
    (1 - p.contact[j / 2]) *
    direction *
    (p.toe[j / 2] +
      Math.min(18, Math.max(0, lift) * 0.31) -
      Math.max(0, lift - 83) * 0.54);
  const denim = "#526079",
    shadow = "#303852";
  const panel = (
    x: number,
    y: number,
    x2: number,
    y2: number,
    content: string,
  ) => {
    const h = Math.max(59, Math.hypot(x2 - x, y2 - y));
    return group(
      `translate(${x} ${y}) rotate(${(Math.atan2(x - x2, y2 - y) * 180) / Math.PI}) scale(${s} ${h / 110})`,
      content,
    );
  };
  const shoe = group(
    `translate(${ankle} ${y}) rotate(${toe}) scale(${direction < 0 ? -1 : 1} 1)`,
    path(
      "#fffbea",
      `M-25-13Q-32 7-27 23Q3 28 ${30 + 14 * Math.abs(direction)} 25Q${34 + 14 * Math.abs(direction)} 11 31 7L17-12Z`,
      ink,
      3,
    ) + line("M-26 17Q10 25 43 19M8 8l10-5m-3 10 9-6", "#9d9eab", 3),
  );
  const lower = panel(
    k,
    m,
    ankle,
    y,
    path(
      denim,
      "M-31-7Q-48 23-33 51L-40 86  -33 92 -36 105Q-5 120 36 106L32 94 40 85Q45 58 35 22L38 4 26-9Z",
      ink,
      3,
    ) +
      path(
        shadow,
        "M-31 4L8 22-25 15-10 61 16 76-22 69 2 87-31 82-23 98 11 107-33 104-30 91-38 85-31 48Z",
      ) +
      line("M29 16L32 64 5 78M-16 100L25 98 34 92", "#a9bac2", 2),
  );
  const upper = panel(
    hip,
    0,
    k,
    m,
    path(
      denim,
      "M-29-9L28-8Q46 27 34 86L40 107 32 119Q0 132-34 112L-28 104-35 98Z",
      ink,
      3,
    ) +
      path(shadow, "M-28 6L-14 42-19 84 18 98-27 96-6 110-29 105-33 97Z") +
      line("M24 5L28 94 10 104", "#a9bac2") +
      group(
        `translate(${back ? -24 : -6} 14)`,
        path("#74869a", "M0 13L44 18 43 66 2 69Z", ink, 2.5) +
          path("#96a6af", "M-2 12L46 16 44 30 21 34-2 27Z", ink) +
          dot(22, 27, 3, ink) +
          line("M6 37v26l23-2", "#a9bac2"),
      ),
  );
  const sole =
    s === -1 && p.kick > 0.01
      ? group(
          `translate(${ankle} ${y}) rotate(${toe}) scale(${0.55 + 0.58 * p.kick} ${p.kick})`,
          path(
            "#fffbea",
            "M-34 19Q-43-59 0-62Q45-60 34 15Q28 46 0 43Q-31 43-34 19Z",
            ink,
            3,
          ) +
            path(
              "#ced0d7",
              "M-25 13Q-33-51 0-52Q33-50 25 14Q20 36 0 34Q-23 34-25 13Z",
            ) +
            line(
              "M-20-30L0-22 20-30M-21-15L0-7 21-15M-19 2L0 9 19 2M-12 18H12",
              "#9397aa",
              4,
            ),
        )
      : "";
  return shoe + lower + upper + sole;
}

export default function dancer(p: Pose) {
  const cos = Math.cos(p.yaw),
    sin = Math.sin(p.yaw),
    back = cos < 0;
  const yaw = (p.yaw * 180) / Math.PI,
    hips = (p.hips * 180) / Math.PI;
  const ribs = 0.76 * yaw + 0.24 * hips;
  const shoulderRoll = -p.roll * 0.52;
  const section = turnBody([
    { y: -191, width: 29, depth: 30, yaw, forward: 2 },
    { y: -162, width: 34, depth: 32, yaw },
    { y: -145, width: 106, depth: 59, yaw, roll: shoulderRoll },
    { y: -130, width: 101, depth: 65, yaw, roll: shoulderRoll },
    {
      y: -106,
      width: 92,
      depth: 77,
      yaw: ribs,
      forward: 6,
      roll: shoulderRoll * 0.65,
    },
    { y: -77, width: 78, depth: 64, yaw: ribs, forward: 3 },
    {
      y: -51,
      width: 71,
      depth: 56,
      yaw: (yaw + hips) / 2,
      roll: p.roll * 0.35,
    },
    { y: -25, width: 83, depth: 66, yaw: hips, roll: p.roll * 0.65 },
    { y: -5, width: 99, depth: 79, yaw: hips, roll: p.roll },
  ]);
  const pt = ({ x, y }: Point) => x + " " + y + " ";
  const edge = (y: number, u: number) => pt(section(y).outline(u));
  const surface = (y: number, lon: number) => pt(section(y).surface(lon));
  const shoulders = [section(-135).surface(-90), section(-135).surface(90)];
  const near = shoulders[0].depth > shoulders[1].depth ? -1 : 1;
  const sleeve = (s: number) => {
    const i = (s + 1) / 2,
      anchor = shoulders[i];
    return arm(
      p.arms[s + 1],
      p.arms[s + 2],
      s > 0,
      anchor.x,
      p.reach[i],
      anchor.y + 135 - s * sin * 4,
    );
  };
  const spine = `rotate(${p.lean})`;
  const belt = group(
    `rotate(${p.roll}) scale(${0.8 + 0.2 * Math.abs(Math.cos(p.hips))} 1)`,
    path("#53617a", "M-57 5L-48-18Q0-8 48-18L57 5 4 32Z") +
      path("#35425b", "M-52-8L-48-22Q0-10 48-22L52-8Q0 5-52-8Z", ink, 3) +
      sides(() => line("M24-18l3 14M18 1Q31 18 53 9", "#a7b9c4", 3)) +
      (Math.cos(p.hips) > 0
        ? group(
            `translate(${Math.sin(p.hips) * 35} 0)`,
            dot(0, -8, 4, "#ffd078") + line("M7 1L6 19 0 23", ink),
          )
        : ""),
  );
  const neck =
    path(
      light,
      `M${edge(-191, -1)}L${edge(-162, -1)}
    Q${edge(-153, -1.43)}${edge(-136, -1)}
    Q${edge(-110, -1.03)}${edge(-51, -0.96)}
    L${edge(-5, -1)}${edge(-5, 1)}${edge(-51, 0.96)}
    Q${edge(-110, 1.03)}${edge(-136, 1)}
    Q${edge(-153, 1.43)}${edge(-162, 1)}
    L${edge(-191, 1)}Z`,
      ink,
      3,
    ) + path(shade, "M-14-183L15-184 15-169-10-153-15-163Z");
  const straps = [-1, 1]
    .map((s) => {
      const lon = (back ? 180 : 0) + s * 47;
      const anchor = section(-146).surface(lon);
      if (!anchor.visible) return "";
      const side = Math.sign(anchor.x) || 1;
      const a = section(-162).outline(side),
        b = section(-153).outline(1.43 * side),
        c = section(-136).outline(side);
      let lo = 0,
        hi = 1;
      const bezier = (a: number, b: number, c: number, t: number) =>
        a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t;
      for (let i = 0; i < 9; i++) {
        const t = (lo + hi) / 2;
        if (side * bezier(a.x, b.x, c.x, t) < Math.abs(anchor.x)) lo = t;
        else hi = t;
      }
      const root = {
        x: bezier(a.x, b.x, c.x, lo),
        y: bezier(a.y, b.y, c.y, lo) + 1,
      };
      return line(
        `M${pt(root)} Q${pt(anchor)}${surface(-114, lon)}`,
        "#a71237",
        6,
      );
    })
    .join("");
  const neckline = `M${edge(-128, -0.92)} Q${edge(-126 + 17 * Math.max(0, cos), 0)}${edge(-128, 0.92)}`;
  const shirt = path(
    "#ed2046",
    neckline +
      `Q${edge(-104, 1.14)}${edge(-55, 1)} L${edge(-26, 1)}
    Q${edge(-17, 0)}${edge(-26, -1)} L${edge(-55, -1)}
    Q${edge(-104, -1.14)}${edge(-128, -0.92)}Z`,
    "#741734",
    3,
  );
  const shadow = path(
    "#b50e39",
    `M${edge(-123, -0.91)}
    Q${edge(-96, -0.79)}${edge(-90, -0.14)} L${edge(-91, -0.76)}
    Q${edge(-64, -0.57)}${edge(-66, 0.72)}
    L${edge(-57, -0.77)}${edge(-49, -0.11)}${edge(-47, -0.8)}
    Q${edge(-27, -0.16)}${edge(-37, 0.92)}
    L${edge(-27, 0.97)}Q${edge(-18, 0)}${edge(-27, -0.97)}L${edge(-55, -0.97)}
    Q${edge(-104, -1.1)}${edge(-123, -0.91)}Z`,
  );
  const seam = section(-77).surface(sin > 0 ? -90 : 90);
  const stitching = line(
    `M${surface(-121, sin > 0 ? -90 : 90)} Q${pt(seam)}${surface(-26, sin > 0 ? -90 : 90)}`,
    "#991439",
    1.6,
  );
  const badge = section(-100).surface(0);
  const detail =
    badge.visible && cos > 0.05
      ? group(
          `translate(${badge.x} ${badge.y}) scale(${cos} 1)`,
          path("#fff9df", "M0-9L3-2 10 0 3 2 0 9-3 2-10 0-3-2Z"),
        )
      : "";
  const jewelry =
    cos > 0.02
      ? line(
          `M${edge(-158, -0.83)}Q${surface(-135, 0)}${edge(-158, 0.83)}`,
          "#fff8da",
          3,
        ) + dot(section(-147).surface(0).x, -147, 3.5, "#ffcf50")
      : "";
  const body =
    neck +
    straps +
    shirt +
    shadow +
    stitching +
    line(neckline, back ? "#ad133d" : "#ff7982", 2) +
    detail +
    jewelry;
  const first =
    Math.abs(Math.sin(p.hips)) > 0.48
      ? Math.sign(Math.sin(p.hips))
      : p.feet[1] > p.feet[3]
        ? 1
        : -1;
  return (
    `<g stroke-linejoin="round" stroke-linecap="round">` +
    leg(p, first) +
    leg(p, -first) +
    group(spine, (Math.abs(sin) > 0.56 ? sleeve(-near) : "") + body) +
    belt +
    group(
      spine,
      (Math.abs(sin) <= 0.56 ? sleeve(-near) : "") + sleeve(near) + head(p),
    ) +
    "</g>"
  );
}
