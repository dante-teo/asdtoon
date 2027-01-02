import { live, loadProject, render } from "asd2d/studio";
const root = process.argv[2] ?? "examples/Signal.asd2d",
  id = process.argv[3] ?? "welcome";
const project = loadProject(root);
for (const scale of [50, 100]) {
  const { performance: stats } = await render(project, id, {
    scale,
    benchmark: true,
  });
  console.log({ scale, ...stats });
}
const { server, url } = await live(root, id);
try {
  const { start, end } = await (await fetch(url + "/state")).json();
  for (const pass of ["cold", "warm"]) {
    const times = [];
    for (let n = start; n <= Math.min(end, start + 47); n++) {
      const now = performance.now();
      const response = await fetch(url + "/frame/" + n);
      if (!response.ok) throw Error(await response.text());
      await response.arrayBuffer();
      times.push(performance.now() - now);
    }
    times.sort((a, b) => a - b);
    console.log({
      pass,
      requests: times.length,
      p50Ms: times[Math.floor(times.length * 0.5)],
      p95Ms: times[Math.floor(times.length * 0.95)],
    });
  }
} finally {
  server.close();
}
