import { channels, instance, type Kind } from "./celebrate.js";
import { breathing, exampleProfile, resolveStyle } from "./style.js";

type Entry =
  & { frame: number; serial: number }
  & (
    | { kind: "work" | "cancel"; payload: {} }
    | {
      kind: "switch";
      payload: { entry: number; delay: number; offset: number };
    }
    | { kind: "react"; payload: { intensity: number } }
  );
export function score(seed = 2) {
  const resolved = resolveStyle({ ...exampleProfile, seed });
  const entries: Entry[] = [
    { frame: 0, serial: 0, kind: "work", payload: {} },
    {
      frame: 30,
      serial: 1,
      kind: "switch",
      payload: { entry: 30, delay: 16, offset: 14 },
    },
    { frame: 45, serial: 2, kind: "cancel", payload: {} },
    {
      frame: 72,
      serial: 3,
      kind: "react",
      payload: { intensity: resolved.gestureAmplitude },
    },
    { frame: 72, serial: 4, kind: "react", payload: { intensity: 0.4 } },
  ];
  return { fps: 60, seed, mappingVersion: 1, resolved, entries };
}
// Offsets are relative to invocation; delays belong to individual beats.
export function switchBeats(p: Extract<Entry, { kind: "switch" }>["payload"]) {
  return [{ offset: 0, delay: 0, kind: "enter" }, {
    offset: 4,
    delay: 2,
    kind: "accent",
  }, { offset: p.offset, delay: p.delay, kind: "view" }] as const;
}
export function replay(
  kind: Kind,
  log: ReturnType<typeof score>,
  abruptAt?: number,
) {
  if (log.mappingVersion !== 1 || log.fps !== 60) {
    throw Error("Unsupported score");
  }
  if (log.entries.filter((e) => e.kind === "switch").length > 1) {
    throw Error("Version 1 supports only one switch");
  }
  const actor = instance(kind, undefined, { work: {}, focus: {} });
  actor.track.play(0, breathing(log.resolved, 4));
  const peak = channels[kind](1, 1);
  // Another author shares a key but not the entry layer.
  const key = Object.keys(peak)[0];
  actor.edit(0, { [key]: 0.1 }, { mode: "add", layer: 1 });
  const entries = [...log.entries].sort((a, b) =>
    a.frame - b.frame || a.serial - b.serial
  );
  for (const [index, e] of entries.entries()) {
    const t = e.frame / log.fps;
    switch (e.kind) {
      case "work":
        actor.turn(t, "work");
        break;
      case "switch": {
        const cutoff = entries.slice(index + 1).find((x) =>
          x.kind === "cancel" || x.kind === "switch"
        )?.frame ?? Infinity;
        for (const beat of switchBeats(e.payload)) {
          const start = e.frame + beat.delay + beat.offset;
          if (start >= cutoff) {
            continue;
          }
          const at = start / log.fps;
          if (beat.kind === "view") {
            actor.turn(at, "focus");
          } else if (beat.kind === "accent") {
            actor.at(at).perform("celebrate", {
              duration: 3 / log.fps,
              intensity: 0.2,
            });
          } else {
            actor.edit(at, peak, {
              mode: "add",
              layer: 2,
              duration: abruptAt === start ? 0 : e.payload.entry / log.fps,
            });
          }
        }
        break;
      }
      case "cancel":
        for (const k of Object.keys(peak)) {
          actor.clear(
            t,
            k,
            abruptAt === e.frame ? 0 : 15 / log.fps,
            2,
          );
        }
        break;
      case "react":
        actor.edit(t, channels[kind](1, e.payload.intensity), {
          layer: 3,
          hold: 4 / log.fps,
          release: 8 / log.fps,
        });
        break;
    }
  }
  return actor;
}
