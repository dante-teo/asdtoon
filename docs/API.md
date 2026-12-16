# Public API · 0.1.0

All names come from `asdtoon` except the two filesystem helpers. See the generated [declarations](../dist/index.d.ts) for exact signatures.

## Stage and output

- `createScene({width,height,fps=60,background?})` returns a Scene. Omit background for alpha. Dimensions are positive viewBox units.
- `scene.add(...items)` draws in insertion order. Each item is a Character, SVG fragment or `(snapshot: SceneState) => string`. Fragments have scene coordinates. Each item has its own SVG ID scope. All parts of one character share that scope. See [reusable SVG artwork](#reusable-svg-artwork).
- `scene.evaluate(time)` returns `{time, actors: State[]}` in actor insertion order. Each State contains seconds, numeric pose, bone matrices (`world`) and joint/socket positions (`points`). `actor.evaluate(time)` returns a single State. `actor.base(seconds)` excludes IK and directed gaze.
- `scene.renderSVG(time, {width,height}?)` returns XML with the original viewBox and optional new pixel dimensions. SVG's default aspect fitting applies.
- `asdtoon/node` exports async `writeFrame(scene,path,time,size?)` and `writeSequence(scene,dir,startFrame,count,size?)`. Sequence creates its folder and writes six-digit zero-padded names in [start, start + count). Existing matching files are overwritten.

### Reusable SVG artwork

You can reuse a fragment containing `id="光"` and `fill="url(#光)"` across actors. The renderer prefixes each item's IDs and local references together. Keep each definition and its uses in the same item, and choose distinct IDs for different definitions within that item.

- Quoted `id`, local `href="#…"` and `xlink:href="#…"` support Unicode names. Local `url(#…)` references work in presentation attributes, inline styles and ordinary `<style>` rules.
- Text and `data-*` attributes retain their original values. Keep stable application identifiers in `data-id` if you need to identify parts after rendering.
- CSS ID selectors, SMIL timing references and references across scene items are unsupported. Prefer a class selector for a reusable style rule. CSS classes remain global to the SVG.

## Characters and performance

`human(options?)` makes a fresh Design. `createCharacter(design,fps=60)` creates an instance with independent track and parts map. Treat design objects as immutable once instantiated. `attach(name,boneOrSocket,art,z=100)` adds or replaces a part. [Rig and artwork conventions](characters.md).

`actor.at(time)` creates a Direction. Methods on one direction start simultaneously. `after(delay)` returns a new direction relative to its start. Optional final options use the timeline settings below. L and R are local drawing sides before mirroring.

| Direction method                                       | Default and effect                                                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `pose(values)`, `tiltHead(degrees)`                    | 0.3s transition, held                                                                                            |
| `expression(nameOrPose)`                               | 0.3s. A preset resets expression channels and scales targets by intensity. An object patches only named channels |
| `lookAt(target)`                                       | 0.18s gaze blend. Keeps following position, character face or pure `(seconds) => Point`                          |
| `idle()`, `blink()`                                    | 8s breathing cycle group, 0.18s lid closure                                                                      |
| `nod()`, `shake()`, `shrug()`                          | 0.62s, 0.7s, 1s temporary gestures                                                                               |
| `wave(side="R")`                                       | 1.8s with wrist lag                                                                                              |
| `raise(side="R")`, `lower(side="R")`                   | 0.48s spring lift, 0.3s return and release                                                                       |
| `pointAt(target,side="R")`                             | hand joint reaches toward target and index finger extends                                                        |
| `reach(chain,target,options?,bend?)`, `release(chain)` | fade a world pin in or out over 0.3s. Bend is 1 or -1. Use duration zero for immediate contact                   |

The exported `expressions` table has neutral, happy, sad, angry, confused, surprised, annoyed, embarrassed, tired and deadpan. Typical values are smile and slope −1…1, gazeX/Y −1…1, blink, squint, blush, open and asym 0…1, wide 0…0.35, brow in local pixels and tilt in degrees. Expression tilt adds to head.angle. Combine `smile` and `open` for curved, flat, round and open-mouth poses. Replace mouth art for additional shapes. Directed gaze overlays gazeX/Y. A later full look replaces earlier looks. Use a temporary look with `hold:false` to reveal prior gaze.

## Time and conflicts

`Time` is nonnegative seconds or `frames(index)`. Scene samples use scene fps. Actor schedules use actor fps. Pass `scene.fps` to `createCharacter` to keep both clocks aligned.

Relative starts and sequential actions correct floating-point roundoff near whole frames while preserving intentional subframe times. For example, a six-frame temporary tween starting at frame 12 samples its initial value at 12, reaches its destination at 18 and reveals the underlying pose at 19. That gives seven sampled frames including both endpoints. A zero-duration temporary change occupies just its start instant.

```ts
import { Timeline, frames } from "asdtoon"

const track = new Timeline(60, { flash: 0 })
track.to(frames(18), { flash: 1 }, { duration: 0, hold: false })
console.log([17, 18, 19].map((n) => track.at(frames(n)).flash)) // [0, 1, 0]
```

`new Timeline(fps=60,initial={})` or `actor.track` provides

- `to(start,pose,options?)` for persistent numeric tweens and `keyframes([{at,pose,ease?},...],options?)` for ordered absolute keys. The first key snaps. Each subsequent key defines the destination for its preceding interval. Supply all intended channels at each key.
- `procedural(start,(u,seconds)=>pose,options?)` defaults to temporary additive linear progress. Use the callback to set amplitude. With hold enabled both arguments freeze at the end.
- `at(time)` samples a fresh Pose. `play(start,...actions)` schedules actions in sequence. Build Actions with `tween(pose,options?)`, `wait(duration)`, `sequence(...actions)`, `parallel(...actions)`, `repeat(count,action)` and `motion(duration,(track,startSeconds)=>void)`. Parallel advances by its longest child. Repeat expands a finite number at scheduling time.
- Options include duration (0.3s default), ease (`smooth` for tweens), layer (0), mode (`"replace"` for tweens), intensity (1), hold (true for tweens). Transient gestures default to additive layer 10 with linear phase. `linear`, `smooth` and `spring(damping=6,frequency=10)` are pure easing curves. `blend(a,b,w)` interpolates numeric keys of b from a, preserving unrelated keys. Missing values start at zero. `clamp(x,min=0,max=1)` bounds a number.
- Lower layers run first, then earlier starts, then insertion order. A replace tween snapshots earlier contributions at its start, interpolates from there, and masks those keys while active. A held replacement interrupts them indefinitely. An unheld clip includes its end instant, then reveals the underlying animation at its current time. Add mode sums offsets, interpolating tweens from zero. Put independent movement such as breathing above pose changes. IK runs after the timeline. Release a pin before taking manual control.
- Multiple active targets blend in registration order. A later fully weighted goal wins on the same chain. Register overlapping targets chronologically. Release applies to already registered pins on that chain.

## Geometry

`transform(x,y,angle,sx,sy,pivot)` returns SVG matrix [a,b,c,d,e,f]. Defaults give identity and sy defaults to sx. `multiply(parent,child)` composes, `apply(matrix,point=origin)` maps outward and `local(matrix,worldPoint)` maps back. A singular inverse returns origin. `evaluate(rig,pose,timeSeconds=0,goals=[])` performs FK, then ordered IK. Each Goal supplies chain, world target, optional bend and weight. See [architecture](architecture.md).
