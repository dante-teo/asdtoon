import { readFileSync } from "node:fs";

type Guide = {
  id: string;
  summary: string;
  content: string;
  alias?: string;
  workflow?: {
    topic: string;
    task: string;
    workflow: string;
    alternatives: string;
  };
};
export const usage = "asd2d skills [TOPIC ... | --search WORDS] [--json]";
const overview =
  "ASD2D offline guides. Read related topics with asd2d skills scenes shots or find helpers with asd2d skills --search reach.";

function search(guides: Guide[], query: string, json: boolean) {
  const terms = query.toLowerCase().split(/\s+/);
  const phrase = terms.join(" ");
  const hits: { section: string; text: string; score: number }[] = [];
  for (const { id, summary, content, workflow } of guides) {
    const section = "skills " + id;
    const lines = content.split("\n");
    if (workflow)
      lines.unshift(
        [workflow.task, workflow.workflow, workflow.alternatives].join(" | "),
      );
    lines.unshift(summary);
    let context = "";
    for (const line of lines) {
      const text = line.trim();
      if (!text || text.startsWith("```")) continue;
      const lower = text.toLowerCase();
      if (/^#+ /.test(text)) context = (section + " " + text).toLowerCase();
      else if (!context) context = (section + " " + summary).toLowerCase();
      const matches = terms.filter((term) => lower.includes(term));
      if (!matches.length && text !== summary) continue;
      if (
        !terms.every((term) => lower.includes(term) || context.includes(term))
      )
        continue;
      const signature =
        id === "helpers" &&
        matches.some(
          (term) =>
            lower.startsWith(term + ":") ||
            lower.startsWith("function " + term + "("),
        );
      const score =
        matches.length +
        Number(lower.includes(phrase)) +
        Number(text === summary) +
        (signature ? 4 : 0);
      hits.push({ section, text, score });
    }
  }
  const results = hits
    .sort((a, b) => b.score - a.score)
    .slice(0, 24)
    .map(({ section, text }) => ({ section, text }));
  return json
    ? { query, results }
    : results.map((r) => r.section + "  " + r.text).join("\n") || "No matches";
}

export function skills(
  ids: string[],
  query: string | undefined,
  json: boolean,
) {
  const guides: Guide[] = JSON.parse(
    readFileSync(new URL("./guides.json", import.meta.url), "utf8"),
  );
  if (query !== undefined) {
    if (ids.length) throw Error(usage);
    const trimmed = query.trim();
    if (!trimmed) throw Error(usage);
    return search(guides, trimmed, json);
  }
  if (!ids.length) {
    const topics = guides.map(({ id, summary }) => ({ id, summary }));
    if (json)
      return {
        usage,
        overview,
        topics,
        workflows: guides.flatMap((g) => (g.workflow ? [g.workflow] : [])),
      };
    return [
      overview,
      topics
        .map(({ id, summary }) => "  asd2d skills " + id.padEnd(14) + summary)
        .join("\n"),
      usage,
    ].join("\n\n");
  }
  const selected = ids.map((name) => {
    const guide = guides.find((g) => g.id === name || g.alias === name);
    if (!guide)
      throw Error(`Unknown topic "${name}". Run asd2d skills to list topics.`);
    const { id, summary, content } = guide;
    return { id, summary, content };
  });
  if (json) return selected.length === 1 ? selected[0] : selected;
  return (
    selected.map((g) => g.content).join("\n\n") + "\n\nAll topics: asd2d skills"
  );
}
