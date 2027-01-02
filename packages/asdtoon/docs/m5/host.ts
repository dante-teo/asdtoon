import { readFileSync } from "node:fs";
import { SaxesParser } from "saxes";

export class Element {
  readonly children: Element[] = [];
  writes = 0;
  constructor(
    readonly tag: string,
    readonly attrs: Record<string, string>,
  ) {}
  remove(key: string) {
    delete this.attrs[key];
    this.writes++;
  }
  set(key: string, value: string) {
    this.attrs[key] = value;
    this.writes++;
  }
}
function parse() {
  const stack: Element[] = [];
  let root!: Element;
  const parser = new SaxesParser();
  parser.on("opentag", (t) => {
    const node = new Element(t.name, { ...t.attributes });
    if (stack.length) stack.at(-1)!.children.push(node);
    else root = node;
    stack.push(node);
  });
  parser.on("closetag", () => {
    stack.pop();
  });
  parser
    .write(readFileSync(new URL("./lantern.svg", import.meta.url), "utf8"))
    .close();
  return root;
}
export function walk(root: Element): Element[] {
  return [root, ...root.children.flatMap(walk)];
}
function reference(key: string, value: string) {
  return key === "href" || key === "xlink:href"
    ? /^#([\w-]+)$/.exec(value)?.[1]
    : /^url\(#([\w-]+)\)$/.exec(value)?.[1];
}
function unique(nodes: Element[], id: string) {
  const found = nodes.filter((n) => n.attrs.id === id);
  if (found.length !== 1)
    throw Error(`${id}: expected one match, found ${found.length}`);
  return found[0];
}
function inventory(nodes: Element[]) {
  return nodes.map(({ tag, attrs, children }) => ({
    tag,
    attrs: { ...attrs },
    children: children.length,
  }));
}
export function mount(document: Element, prefix: string, transform: string) {
  if (!prefix || /[^\w-]/.test(prefix)) throw Error("invalid mount prefix");
  const root = parse(),
    nodes = walk(root),
    before = inventory(nodes);
  const targets = {
    carrier: unique(nodes, "carrier"),
    spark: unique(nodes, "spark"),
  };
  const bindings = nodes.flatMap((node) =>
    Object.entries(node.attrs).flatMap(([key, value]) => {
      const id = reference(key, value);
      return id
        ? [{ node, key, value, id, definition: unique(nodes, id) }]
        : [];
    }),
  );
  const occupied = new Set(walk(document).map((node) => node.attrs.id));
  for (const node of nodes) {
    if (!node.attrs.id) continue;
    const id = `${prefix}-${node.attrs.id}`;
    if (occupied.has(id)) throw Error(`duplicate id: ${id}`);
    occupied.add(id);
    node.set("id", id);
  }
  for (const { node, key, value, id, definition } of bindings)
    node.set(key, value.replace(`#${id}`, `#${definition.attrs.id}`));
  const parent = new Element("g", { transform });
  parent.children.push(root);
  document.children.push(parent);
  const snapshot = () =>
    inventory(
      walk(root).filter((n) => n !== targets.carrier && n !== targets.spark),
    );
  function verifyOwnership() {
    const shared = walk(document);
    for (const { node, key, definition } of bindings) {
      const id = reference(key, node.attrs[key] ?? "");
      if (!id || unique(shared, id) !== definition)
        throw Error(`foreign or invalid ${key} reference`);
    }
  }
  return {
    root,
    parent,
    targets,
    before,
    snapshot,
    after: snapshot(),
    verifyOwnership,
  };
}
