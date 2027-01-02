import { scene } from "../../asd2d.ts";
import type pilot from "../../characters/pilot/index.ts";
import type greet from "../../actions/greet/index.ts";
export default scene(({ use }) => {
  const actor = use<typeof pilot>("character:pilot")(
    use("rig:scout"),
    use("prop:badge"),
  );
  use<typeof greet>("action:greet")(actor, use("expression:joy"));
  return { pilot: actor };
});
