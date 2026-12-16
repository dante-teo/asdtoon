import type { Character } from "asdtoon";
import {
  checkGeometry,
  type ComparisonFinding,
  type GeometryFinding,
} from "./geometry.js";

type Pair = readonly [number, number];
interface MissingSubjectFinding {
  actor: string;
  frame: number;
  subject: string;
  code: "missing_subject";
}
interface Policy {
  subject: string;
  steps?: readonly { frames: Pair; maximum: number }[];
  cuts?: readonly {
    actor: string;
    subject: string;
    channel: "position";
    frame: number;
  }[];
  loop?: {
    start: number;
    endExclusive: number;
    endpointTolerance: number;
    maximumStep: number;
  };
}

export function comparePosition(
  actor: string,
  instance: Pick<Character, "inspect">,
  policy: Policy,
) {
  const findings: (
    GeometryFinding | ComparisonFinding | MissingSubjectFinding
  )[] = [];
  const { subject, loop } = policy;
  type Point = { x: number; y: number };
  const samples = new Map<number, Point | undefined>();
  function point(frame: number) {
    if (!samples.has(frame)) {
      samples.set(frame, undefined);
      findings.push(
        ...checkGeometry(actor, instance, frame, (sample) => {
          if (!Object.hasOwn(sample.state.points, subject)) {
            findings.push({ actor, frame, subject, code: "missing_subject" });
            return;
          }
          samples.set(frame, sample.state.points[subject]);
        }),
      );
    }
    return samples.get(frame);
  }
  function compare(
    frames: Pair,
    threshold: number,
    code: "motion_jump" | "loop_endpoint" | "loop_boundary",
  ) {
    if (!Number.isFinite(threshold) || threshold < 0)
      throw Error("Expected a finite nonnegative threshold");
    const a = point(frames[0]),
      b = point(frames[1]);
    if (!a || !b) return;
    const observed = Math.hypot(b.x - a.x, b.y - a.y);
    const record = {
      actor,
      frames: [frames[0], frames[1]] as const,
      subject,
      units: "scene units",
      threshold,
    };
    if (!Number.isFinite(observed))
      findings.push({ ...record, code: "invalid_distance" });
    else if (observed > threshold) {
      const cut =
        code === "motion_jump" &&
        policy.cuts?.some(
          (c) =>
            c.actor === actor &&
            c.subject === subject &&
            c.channel === "position" &&
            c.frame === frames[1],
        );
      findings.push({
        ...record,
        code: cut ? "intentional_cut" : code,
        observed,
      });
    }
  }
  for (const step of policy.steps ?? [])
    compare(step.frames, step.maximum, "motion_jump");
  if (loop) {
    if (!(loop.endExclusive > loop.start)) throw Error("Empty loop");
    compare(
      [loop.start, loop.endExclusive],
      loop.endpointTolerance,
      "loop_endpoint",
    );
    compare(
      [loop.endExclusive - 1, loop.start],
      loop.maximumStep,
      "loop_boundary",
    );
  }
  return findings;
}
