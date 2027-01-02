export * from "asdtoon";
import type { Scene } from "asdtoon";

export type Item = Parameters<Scene["add"]>[number];
export type Nodes = Record<string, Item>;
export interface Setup {
  id: string;
  width: number;
  height: number;
  fps: number;
  start: number;
  end: number;
  params: Readonly<Record<string, unknown>>;
  use<T>(ref: string): T;
  asset(ref: string): string;
}
export interface Frame extends Setup {
  mark(name: string): void;
  frame: number;
  seconds: number;
  t: number;
}
export type SceneSource = Nodes | Scene | ((context: Setup) => Nodes | Scene);
export type Patch = (context: Frame) => Nodes;
export const scene = <T extends SceneSource>(source: T) => source;
export const shot = (sample: Patch) => sample;
