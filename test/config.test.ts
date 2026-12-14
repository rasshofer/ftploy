import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadOptions } from '../src/config.ts';

const cwd = mkdtempSync(path.join(tmpdir(), 'ftploy-'));
writeFileSync(
  path.join(cwd, 'ftploy.json'),
  JSON.stringify({ host: 'file.example', localRoot: 'build', port: 2121 }),
);

test('reads options from ftploy.json', () => {
  assert.deepEqual(loadOptions({ argv: [], env: {}, cwd }), {
    host: 'file.example',
    localRoot: path.join(cwd, 'build'),
    port: 2121,
  });
});

test('environment variables take precedence over ftploy.json', () => {
  const options = loadOptions({
    argv: [],
    env: { FTPLOY_HOST: 'env.example', ftploy_local_root: 'public' },
    cwd,
  });
  assert.equal(options.host, 'env.example');
  assert.equal(options.localRoot, path.join(cwd, 'public'));
});

test('arguments take precedence over environment variables', () => {
  const options = loadOptions({
    argv: ['--host=args.example', '--port', '22', '--remote-root=/www'],
    env: { FTPLOY_HOST: 'env.example' },
    cwd,
  });
  assert.equal(options.host, 'args.example');
  assert.equal(options.port, 22);
  assert.equal(options.remoteRoot, '/www');
});

test('a single exclude is a pattern, several are a list', () => {
  assert.equal(
    loadOptions({ argv: ['--exclude=*.jpg'], env: {}, cwd }).exclude,
    '*.jpg',
  );
  assert.deepEqual(
    loadOptions({
      argv: ['--exclude=*.jpg', '--exclude=*.png'],
      env: {},
      cwd,
    }).exclude,
    ['*.jpg', '*.png'],
  );
});
