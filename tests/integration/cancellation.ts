import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, type AddressInfo } from 'node:net';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';

test(
  'wrapper relays cancellation after worker readiness',
  {
    skip:
      process.platform === 'win32' &&
      'Windows does not deliver POSIX SIGTERM handlers',
  },
  async () => {
    const dir = await mkdtemp(resolve('.runner-'));
    const server = createServer();
    try {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const port = (server.address() as AddressInfo).port;
      await mkdir(`${dir}/tests`);
      await mkdir(`${dir}/docs/m2`, { recursive: true });
      await writeFile(`${dir}/docs/m2/noop.test.mjs`, '');
      await writeFile(
        `${dir}/tests/worker.ts`,
        `import test from 'node:test';
      import { connect } from 'node:net';
      test('pending work', async () => {
        const socket = connect(${port}, '127.0.0.1');
        await new Promise(resolve => socket.once('close', resolve));
      });`,
      );
      const env = { ...process.env };
      delete env.NODE_TEST_CONTEXT;
      const child = spawn(process.execPath, [resolve('scripts/test.mjs')], {
        cwd: dir,
        env,
        detached: true,
        stdio: ['ignore', 'pipe', 'inherit'],
      });
      // The socket stays open for the worker's lifetime. EOF observes teardown
      // without racing OS reaping or depending on the test reporter's buffering.
      child.stdout.resume();
      let disconnected = Promise.resolve();
      let ready = false;
      server.once('connection', (socket) => {
        ready = true;
        disconnected = once(socket, 'close').then(() => {});
        child.kill('SIGTERM');
      });
      const closed = once(child, 'close');
      let expired = false;
      const guard = setTimeout(() => {
        expired = true;
        if (child.pid) process.kill(-child.pid, 'SIGKILL');
      }, 60000);
      try {
        const [code] = await closed;
        await disconnected;
        assert.ok(!expired, `cancellation check timed out (ready=${ready})`);
        assert.ok(ready, 'wrapper exited before worker connected');
        assert.notEqual(code, 0);
      } finally {
        clearTimeout(guard);
      }
    } finally {
      server.close();
      await rm(dir, { recursive: true, force: true });
    }
  },
);
