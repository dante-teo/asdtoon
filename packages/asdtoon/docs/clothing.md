# Connected geometry and clothing

Use bone names, socket names or a point along a link. Widths are diameters in drawing units, scaled by absolute actor scale. A number means constant width. An array supplies one width per node. For `limb`, use an array for multiple intermediate joints.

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

An outfit replaces its slot for all sampled times. Use a view or procedural art for a scheduled change. Bind weighted vertices in scene coordinates before scheduling motion. [Geometry example](../examples/geometry.ts)

## Artist-directed elbows

Use `deformableLimb` when the drawing can stretch or shorten in projection. The [two-handed cup example](../examples/directed-elbows.ts) lowers the cup, then moves the elbows with both grips stationary. The [shot fixture](../skills/asdtoon-animator/examples/fixtures/contact.ts) also supplies the standalone animator lesson. Run `pnpm build` and `pnpm exec tsx examples/directed-elbows.ts` to generate `output/directed-elbows.svg`.

```ts
import { createCharacter, deformableLimb } from "asdtoon"

const actor = createCharacter({
  bones: { shoulder: { x: 40, y: 20 }, elbow: { x: 30, y: 60 }, palm: { x: 70, y: 50 } },
  sockets: { grip: { bone: "palm" } },
})
const arm = deformableLimb({
  from: "shoulder", through: "elbow", to: "grip",
  width: 14, fill: "peachpuff", outline: { width: 2, color: "black" },
})
actor.parts.upper = { art: arm.back, z: 1 }
actor.parts.lower = { art: arm.front, z: 3 }
actor.at(0).pose({ "elbow.x": 48, "elbow.y": 72 }, { duration: 0.5 })
```

Give all three controls the same parent to move them independently. Each anchor accepts a bone name, a socket name or a point along a link such as `{ from: "shoulder", to: "elbow", at: 0.5 }`. Supply one `through` anchor. It controls the curve, so the painted centerline can round the corner without touching the elbow marker. The stroke ends at `to`. This artwork reads the evaluated pose and leaves bone lengths, reach constraints and sockets alone. For fixed-length contact, see [the wrist and grip example](attachments.md#pick-up-a-cup-and-put-it-back).

Draw both parts in scene space without a part bone. Place a table at z = 2 between the upper arm and the forearm. Use opaque fills. The layers overlap farther up the arm for tight bends. When the upper arm collapses, the front layer draws the whole bend.

Supply a finite positive `width` for the fill diameter. The optional `outline.width` must be finite and nonnegative. Both scale with absolute actor scale. A visible outline adds an inner fold when the bend has room for it. Set `crease: false` to omit the fold. Use `limb` for tapered segments.

The inner edges meet at a distance of `r × cot(angle / 2)` from the elbow, where `r` is the radius to the middle of the outline. The crease fades as that intersection leaves either link. The overlap still accounts for the bend when the crease is disabled.

Canvas hosts can call `arm.strokes(actor.evaluate(t))`. Each of `back` and `front` is an ordered array of strokes. The stroke count can change with the pose. Apply each stroke’s `lineCap` to keep the join flat and the hand rounded. Preserve the order of strokes within a layer, including repeated colors. Draw the intervening artwork between calls for the back and front layers.

```js
function drawLayer(ctx, lines) {
  ctx.save()
  ctx.lineJoin = "round"
  for (const { d, color, width, lineCap } of lines) {
    if (!width) continue
    ctx.lineCap = lineCap
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(new Path2D(d))
  }
  ctx.restore()
}
```

## Foreground boundaries

Keep crossing links on independently ordered parts. Joining a whole silhouette can erase the forearm border over the torso. Shirt sleeves use link fractions, with the elbow at 1 and wrist at 2. [Occlusion example](../examples/occlusion.ts)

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

## Hide a palm behind a moving phone

Use depth alone when the entire prop sits in front of the arm. For a grip, split the thumb from the palm. Reuse one unpainted SVG shape for the phone and its mask. Leave the thumb out of the target list so it can cross the glass.

```ts
import { createCharacter, humanoidRig } from "asdtoon"

const phone = '<rect x="-17" y="-54" width="34" height="64" rx="5"/>'
const actor = createCharacter({
  ...humanoidRig(),
  parts: {
    palm: { bone: "gripR", art: '<circle r="19" fill="tan"/>' },
    thumb: { bone: "gripR", z: 2, art: '<circle cx="9" r="6" fill="tan"/>' },
  },
})
actor.attach("phone", {
  anchor: "gripR",
  z: -1,
  art: '<g fill="#273147">' + phone + '</g>',
  occludes: { parts: ["palm"], shape: phone },
})
```

The mask uses the prop’s local coordinates and follows its transform. Use unpainted geometry so the renderer can fill the silhouette black for masking and pink for debugging. For a changing mask, supply a function of state. Return an empty string to switch it off.

- Target part names on the same character. Include wardrobe names such as `coat.cuff` and any separate speed-line or trail parts that should disappear behind the prop.
- If a view removes the phone, the palm becomes visible. If you isolate the palm with `drawParts`, its mask still applies even when you omit the phone artwork.
- To see the masked area, append `scene.add(({ actors }) => actor.drawOccluders(actors[0]))` when this character is first in the scene. Remove the overlay before delivery.

The [typing study](../examples/typing.ts) masks both sleeves and palms with one laptop lid. A raised hand reappears as it crosses the top edge. The same mask works when you combine fragments from different poses in one scene callback.
