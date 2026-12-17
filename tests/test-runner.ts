import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';

for (const workers of ['1', '2']) {
  test(`wrapper propagates failure and executes each case once (${workers} workers)`, async () => {
    const dir = await mkdtemp(resolve('.runner-'));
    try {
      await mkdir(`${dir}/tests`);
      await mkdir(`${dir}/docs/m2`, { recursive: true });
      for (const [file, name] of [
        ['tests/broken.ts', 'broken'],
        ['docs/m2/healthy.test.mjs', 'healthy'],
      ]) {
        await writeFile(
          `${dir}/${file}`,
          `import test from 'node:test';
          import { appendFileSync } from 'node:fs';
          test('${name}', () => {
            appendFileSync('${name}.count', 'x');
            ${name === 'broken' ? "throw new Error('intentional fixture failure');" : ''}
          });`,
        );
      }
      const env = {
        ...process.env,
        TEST_CONCURRENCY: workers,
      } as NodeJS.ProcessEnv;
      delete env.NODE_TEST_CONTEXT;
      const result = spawnSync(
        process.execPath,
        [resolve('scripts/test.mjs')],
        {
          cwd: dir,
          env,
          encoding: 'utf8',
          timeout: 60000,
          killSignal: 'SIGKILL',
        },
      );
      assert.ifError(result.error);
      assert.equal(result.signal, null);
      assert.notEqual(result.status, 0);
      assert.match(
        result.stdout + result.stderr,
        /intentional fixture failure/,
      );
      for (const name of ['broken', 'healthy']) {
        assert.equal(
          await readFile(`${dir}/${name}.count`, 'utf8'),
          'x',
          `${name} must run exactly once`,
        );
      }
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}

test('wrapper rejects unsupported concurrency before discovery', () => {
  const result = spawnSync(process.execPath, ['scripts/test.mjs'], {
    env: { ...process.env, TEST_CONCURRENCY: '0' },
    encoding: 'utf8',
    timeout: 60000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /TEST_CONCURRENCY must be 1 or 2/);
});

for (const [scenario, option] of [
  ['empty integration discovery', '--integration'],
  ['an unmatched case name', '--test-name-pattern=absent'],
] as const) {
  test(`wrapper rejects ${scenario}`, async () => {
    const dir = await mkdtemp(resolve('.runner-'));
    try {
      await mkdir(`${dir}/tests/integration`, { recursive: true });
      await writeFile(
        `${dir}/tests/example.ts`,
        `import test from 'node:test'; test('present', () => {});`,
      );
      const env = { ...process.env };
      delete env.NODE_TEST_CONTEXT;
      const result = spawnSync(
        process.execPath,
        [resolve('scripts/test.mjs'), option],
        {
          cwd: dir,
          env,
          encoding: 'utf8',
          timeout: 60000,
        },
      );
      assert.ifError(result.error);
      assert.equal(result.status, 1, result.stderr);
      assert.match(result.stdout, /No matching test cases executed/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}
