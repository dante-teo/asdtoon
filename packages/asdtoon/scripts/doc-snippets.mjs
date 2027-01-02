export function* docSnippets(text) {
  for (const match of text.matchAll(
    /^`{3}(?:ts|typescript)\r?\n([\s\S]*?)^`{3}\s*$/gm,
  )) {
    const line = text.slice(0, match.index).split("\n").length + 1;
    yield { line, source: match[1] };
  }
}
