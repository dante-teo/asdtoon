import { frames, type Character } from "asdtoon";

export interface ComparisonFinding {
  actor: string;
  frames: readonly [number, number];
  subject: string;
  code: "motion_jump" | "loop_endpoint" | "loop_boundary" | "intentional_cut" | "invalid_distance";
  units: string;
  threshold: number;
  observed?: number;
}

export interface GeometryFinding {
  actor: string;
  frame: number;
  kind: "bone" | "joint" | "socket" | "part";
  subject: string;
  subjectOwner: "unknown" | "actor";
  component: string;
  code: "invalid_transform" | "invalid_point";
}

type Inspection = ReturnType<Character["inspect"]>;

// Keep inspection objects out of the report. Consumers may measure or render
// only in onValid, after every resolved component has passed the gate.
export function checkGeometry(
  actor: string,
  instance: Pick<Character, "inspect">,
  frame: number,
  onValid?: (sample: Inspection) => void,
): GeometryFinding[] {
  if (!Number.isSafeInteger(frame)) throw Error("Expected an integer frame");
  let sample: Inspection;
  try {
    sample = instance.inspect(frames(frame));
  } catch (error) {
    const prefix = "Invalid transform for ";
    if (!(error instanceof Error) || !error.message.startsWith(prefix))
      throw error;
    return [
      {
        actor,
        frame,
        kind: "bone",
        subject: error.message.slice(prefix.length),
        subjectOwner: "unknown",
        component: "matrix",
        code: "invalid_transform",
      },
    ];
  }
  const findings: GeometryFinding[] = [];
  for (const [subject, point] of Object.entries(sample.state.points)) {
    const kind = Object.hasOwn(sample.state.world, subject)
      ? "joint"
      : "socket";
    for (const component of ["x", "y"] as const) {
      if (!Number.isFinite(point[component]))
        findings.push({
          actor,
          frame,
          kind,
          subject,
          subjectOwner: "actor",
          component,
          code: "invalid_point",
        });
    }
  }
  for (const [subject, matrix] of Object.entries(sample.matrices)) {
    for (const [i, component] of ["a", "b", "c", "d", "e", "f"].entries()) {
      if (!Number.isFinite(matrix[i]))
        findings.push({
          actor,
          frame,
          kind: "part",
          subject,
          subjectOwner: "actor",
          component,
          code: "invalid_transform",
        });
    }
  }
  if (!findings.length) onValid?.(sample);
  return findings;
}
