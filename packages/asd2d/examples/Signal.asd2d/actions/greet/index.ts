import type { Character, Pose } from "../../asd2d.ts";
export default function greet(pilot: Character, joy: Pose) {
  pilot.at(0.08).blink().after(0.12).expression(joy).tiltHead(-7);
  pilot.at(0.33).wave("R");
  pilot.at(1.36).tiltHead(2).after(0.22).nod({ intensity: 0.55 });
}
