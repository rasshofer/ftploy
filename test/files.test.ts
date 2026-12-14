import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { collectFiles, remotePath } from '../src/files.ts';

const root = mkdtempSync(path.join(tmpdir(), 'ftploy-'));
mkdirSync(path.join(root, 'css'));
mkdirSync(path.join(root, 'img', 'icons'), { recursive: true });
writeFileSync(path.join(root, 'index.html'), '');
writeFileSync(path.join(root, '.htaccess'), '');
writeFileSync(path.join(root, '.DS_Store'), '');
writeFileSync(path.join(root, 'css', 'style.css'), '');
writeFileSync(path.join(root, 'img', 'icons', 'logo.svg'), '');

const relative = (files: { relative: string }[]) =>
  files.map((file) => file.relative).sort();

test('collects files including dot files and all directories', async () => {
  const result = await collectFiles({ files: '**/*', localRoot: root });
  assert.deepEqual(result.directories, ['css', 'img', 'img/icons']);
  assert.deepEqual(relative(result.files), [
    '.DS_Store',
    '.htaccess',
    'css/style.css',
    'img/icons/logo.svg',
    'index.html',
  ]);
  assert.equal(
    result.files.find((file) => file.relative === 'index.html')?.local,
    path.join(root, 'index.html'),
  );
});

test('ignores excluded patterns', async () => {
  const result = await collectFiles({
    files: '**/*',
    localRoot: root,
    exclude: ['.DS_Store', 'img/**'],
  });
  assert.deepEqual(result.directories, ['css']);
  assert.deepEqual(relative(result.files), [
    '.htaccess',
    'css/style.css',
    'index.html',
  ]);
});

test('uses an explicit list of files as is', async () => {
  const result = await collectFiles({
    files: ['index.html', 'css'],
    localRoot: root,
    exclude: 'index.html',
  });
  assert.deepEqual(result.directories, ['css']);
  assert.deepEqual(relative(result.files), ['index.html']);
});

test('builds remote paths', () => {
  assert.equal(remotePath('/www/', 'css/style.css'), '/www/css/style.css');
  assert.equal(remotePath('/', ''), '/');
  assert.equal(remotePath('www', 'index.html'), 'www/index.html');
});
