# Breaking changes from 0.2.0

| Previous call                        | 0.3.0                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `createCharacter(human(), 30)`       | `createCharacter(humanoidRig(), {fps:30})`                                      |
| `actor.attach("tag","gripL",svg,10)` | `actor.attach("tag",{anchor:"gripL",art:svg,z:10})`                             |
| `actor.wear({band:{art:svg}})`       | `actor.wear({parts:{band:{art:svg}}})`                                          |
| `actor.wear({})`                     | `actor.removeOutfit()`                                                          |
| Temporary look with boolean hold     | `actor.at(1).lookAt(target,{hold:0.5,release:0.2})`                             |
| Global silhouette for a crossing arm | `actor.wear(articulated({base,outline,links}))` or `actor.wear(shirt(options))` |

The humanoid rig has no illustration. Replace the old half-width setting with explicit full shoulder and hip widths. Supply artwork through parts or garments. Shirt now creates a base and independent branches. Use depth and handLayer for overlap. Outfit part names are scoped as slot.name. Mark anatomy with region and use covers to suppress it.

Use world for exact upright orientation. Gravity enables swing by default. The positional attach overload and numeric fps overload are removed. Constraints use timed holds and optional layer-specific release. Generated IK and look keys no longer exist. Missing neutral expression channels can be undefined until first authored. Read optional channels with a zero fallback. The former illustrated demo, studies and movie encoder examples were removed. Preview now displays a technical fixture.

The package is ESM. Use the local archive from pnpm pack. No compatibility entry points or deprecated aliases are included.
