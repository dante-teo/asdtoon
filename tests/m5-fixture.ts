import test from "node:test";
import assert from "node:assert/strict";
import { Element, mount, walk } from "../docs/m5/host.js";

test("two lanterns preserve source art and resolve references document-wide", () => {
  const doc = new Element("svg", {});
  const a = mount(doc, "a", "translate(12 20) rotate(30)");
  const b = mount(doc, "b", "translate(50 8) rotate(-20)");
  assert.deepEqual(a.before, b.before);
  for (const n of walk(a.root)) assert.ok(!walk(b.root).includes(n));
  for (const [prefix, copy] of [
    ["a", a],
    ["b", b],
  ] as const) {
    assert.ok(
      doc.children.includes(copy.parent) &&
        copy.parent.children.includes(copy.root),
    );
    copy.verifyOwnership();
    const nodes = walk(copy.root);
    copy.before.forEach(({ attrs }, i) => {
      const expected = { ...attrs };
      if (attrs.id) expected.id = `${prefix}-${attrs.id}`;
      if (attrs.fill === "url(#ember)") expected.fill = `url(#${prefix}-ember)`;
      assert.deepEqual(nodes[i].attrs, expected);
    });
    const housing = copy.targets.carrier.children[0];
    assert.equal(housing.attrs.transform, "translate(23 12) rotate(-8)");
    assert.equal(housing.attrs.fill, `url(#${prefix}-ember)`);
    assert.equal(housing.children[0].attrs.fill, undefined);
    const writes = copy.targets.carrier.writes;
    copy.targets.carrier.set("transform", `rotate(${writes + 10})`);
    assert.equal(copy.targets.carrier.writes, writes + 1);
    assert.deepEqual(copy.snapshot(), copy.after);
  }
  const housing = a.targets.carrier.children[0];
  const writes = housing.writes;
  housing.attrs.fill = "url(#b-ember)";
  assert.equal(housing.writes, writes);
  assert.notDeepEqual(a.snapshot(), a.after);
  assert.throws(a.verifyOwnership, /foreign/);
  housing.set("fill", "url(#lost)");
  assert.throws(a.verifyOwnership, /lost.*found 0/);
  housing.set("fill", "url(#a-ember)");
  doc.children.push(new Element("linearGradient", { id: "a-ember" }));
  assert.throws(a.verifyOwnership, /a-ember.*found 2/);
});

test("invalid fragment prefix leaves the document untouched", () => {
  const doc = new Element("svg", {});
  assert.throws(() => mount(doc, "lantern.v1", ""), /invalid mount prefix/);
  assert.deepEqual(doc.children, []);
});

test("a colliding placement ID rejects the mount before attachment", () => {
  const doc = new Element("svg", {});
  const existing = new Element("g", { id: "a-carrier" });
  doc.children.push(existing);
  assert.throws(() => mount(doc, "a", ""), /duplicate id: a-carrier/);
  assert.deepEqual(doc.children, [existing]);
});
