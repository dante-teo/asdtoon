import { orb } from "../../examples/orb.js";
export const actor = orb(), twin = orb();
actor.at(1).lookAt({ x: 100, y: 30 }, { duration: 0 }).blink({ duration: 1 });
actor.at(3).pose({ "orb.angle": 90 }, { duration: 0 });
