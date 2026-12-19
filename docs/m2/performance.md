# M2 rendering cost and retained heap

After `pnpm build`, run `node docs/m2/performance.mjs`. Compare runs on the same machine with the same runtime and loading path. The [recorded results](performance-results.json) include per-pass times and environment details. Peak RSS includes startup and rendering. Retained JavaScript heap measures the whole isolate after collection.
