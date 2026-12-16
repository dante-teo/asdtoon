# Connected geometry and clothing

Use bone names, socket names or a point along a link. Widths are diameters in drawing units, scaled by absolute actor scale. A number means constant width. An array supplies one width per node. Use an array for multiple intermediate joints.

```ts
import { createCharacter, limb, segments, silhouette, clipped } from "asdtoon"
const actor = createCharacter({
  bones: { a: {}, b: { parent: "a", x: 45 }, c: { parent: "b", x: 40 } },
  parts: {},
})
const outline = { color: "#222", width: 2 }
const bar = {
  from: "a",
  through: "b",
  to: "c",
  width: [20, 17, 12],
  fill: "#ccc",
}
actor.parts.link = { region: "upper", art: limb({ ...bar, outline }) }
actor.at(0).pose({ "b.angle": 70 }, { duration: 1 })
const cloth = segments({
  ...bar,
  to: { from: "b", to: "c", at: 0.8 },
  width: [25, 22, 18],
  fill: "teal",
})
actor.wear({
  covers: ["upper"],
  parts: {
    link: {
      art: silhouette(
        outline,
        {
          bone: "a",
          shape: '<rect x="-20" y="-20" width="35" height="40"/>',
          fill: "teal",
        },
        ...segments(bar),
        ...cloth,
      ),
    },
  },
})
actor.wear(
  {
    parts: {
      patch: {
        bone: "b",
        z: 2,
        art: clipped(
          "edge",
          '<circle r="7"/>',
          '<rect x="-10" width="20" height="5" fill="gold"/>',
        ),
      },
    },
  },
  "extras",
)
```

Use `actor.removeOutfit()` to restore the base parts in the default slot. A slot replaces its entire previous map immediately for all times. Slots apply in creation order after view parts. Set covers to an array of region names to suppress matching earlier layers. View patches can use null to hide a named part. Use a view cue or procedural art for scheduled changes. A numeric z or a pure function of State controls drawing order. Separate crossing links into distinct parts when you need a visible interior line.

`limb({...bar,connection:"segmented",outline})` draws each capsule separately. Continuous geometry paints borders first and interiors second. Shapes in a silhouette inherit fill and stroke. Use opaque geometry without inline paint or embedded IDs because each shape is emitted twice. Supply bone-local geometry with a bone, scene coordinates otherwise. Generated segments already use scene coordinates. Outline width is the exterior thickness. Joins are round. A shorter link contained in one end disc collapses to that disc. Per-bone stretch affects joint locations, while diameters follow actor scale. Use custom surfaces for other contours and caps.

`bindVertex(rest,{x,y,weights:{a:1,b:2}})` returns a function from State to Point. Bind in scene coordinates before scheduling movement. Weights normalize automatically. `skinPath(rest,commands)` applies the same mapping to M/L/Q/C/Z coordinates, including curve controls. See [working example](../examples/geometry.ts). Extreme folds can self-intersect. `clipped(id,boundary,art)` uses SVG clipPath in the same coordinate system. Assign unique IDs within each actor.

## Foreground boundaries

Use [articulated](../examples/consumer.ts) when the distal link must remain visible over the base. Supply a base Surface, outline, optional trim and a links map. Each entry accepts a chain's upper, lower and end names, three widths, fill and optional z, cover, endShape and endLayer. For trousers use leg chains with region set to lower. For an independent cuff provide cover.cuff in coordinates centered at the garment edge with +Y along the link. Cover length runs from 0 through 1 at the hinge to 2 at the tip. Optional cover.width controls taper. The end shape uses end-bone coordinates. Joined merges it with the underlying link. Front draws it above coverage.

Only root discs merge with the base. Branch contours omit the initial arc while retaining the closed fill. The base draws at z (default 0), trim at z+1 and branches at z+2 unless overridden. Later keys win ties. To put a limb above a face or its opposite, raise the branch z or return a depth from a pure pose callback. A branch is one depth plane. For alternating overlaps within a branch, split it into surfaces and use openStart, custom contour or clipped. The root must overlap the supplied base.

[Shirt fixture](../examples/occlusion.ts) uses the same algorithm with region upper, R then L, independent sleeves, cuffs, depth and handLayer. Long sleeves default to a foreground hand. Short sleeves use joined hands. Supply a paint-free torso in torso coordinates, optional hand, trim and armWidth. For different proportions keep the torso boundary aligned with the chosen shoulder width.

### Shirt drawing order

For a torso at `z: 4`, set the shirt base to 5. Trim draws at 6 and the left arm at 7. The explicit right arm depth of 9 is absolute. Omitting `z` gives a base of 0, trim at 1 and arms at 2 unless overridden.

```ts
import { rect, shirt } from "asdtoon"

const outfit = shirt({
  z: 5,
  torso: rect({ x: -50, y: -98, width: 100, height: 105 }),
  trim: rect({ x: -40, y: -60, width: 80, height: 4, fill: "teal" }),
  fill: "white",
  skin: "#ffd2b8",
  outline: { color: "#27253e", width: 3 },
  depth: { R: 9 },
})
```
