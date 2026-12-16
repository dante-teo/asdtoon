import { clamp, seconds, smooth, type Time, type Ease } from "./time.js"
export interface EnvelopeOptions {
  duration?: Time
  hold?: Time
  release?: Time
  layer?: number
  ease?: Ease
}
export class Envelope {
  readonly duration: number
  readonly layer: number
  private readonly ease: Ease
  private end: number
  private fade: number
  constructor(
    readonly start: number,
    private fps: number,
    o: EnvelopeOptions,
  ) {
    this.duration = seconds(o.duration ?? 0, fps)
    this.layer = o.layer ?? 0
    if (!Number.isFinite(this.layer)) throw Error("Invalid layer")
    this.ease = o.ease ?? smooth
    this.end =
      o.hold === undefined && o.release === undefined
        ? Infinity
        : seconds(start + this.duration + seconds(o.hold ?? 0, fps), fps)
    this.fade = seconds(o.release ?? 0, fps)
  }
  release(t: number, duration: Time) {
    if (this.start <= t && t <= this.end) {
      this.fade = seconds(duration, this.fps)
      this.end = t
    }
  }
  weight(t: number) {
    if (
      t < this.start ||
      (Number.isFinite(this.end) &&
        t >= seconds(this.end + this.fade, this.fps))
    )
      return 0
    const entry = this.duration
      ? this.ease(clamp((Math.min(t, this.end) - this.start) / this.duration))
      : 1
    const w =
      entry * (t <= this.end ? 1 : 1 - smooth((t - this.end) / this.fade))
    if (!Number.isFinite(w)) throw Error("Invalid envelope weight")
    return w
  }
}
export function order(a: { env: Envelope }, b: { env: Envelope }) {
  return a.env.layer - b.env.layer || a.env.start - b.env.start
}
