import { stat } from 'node:fs/promises';
import path from 'node:path';
import { glob } from 'tinyglobby';

export interface FileSelection {
  files: string | string[];
  localRoot: string;
  exclude?: string | string[];
}

export interface LocalFile {
  /** Absolute local path */
  local: string;
  /** Path relative to `localRoot`, always using forward slashes */
  relative: string;
}

const toPosix = (file: string) => file.split(path.sep).join('/');

export async function collectFiles({
  files,
  localRoot,
  exclude,
}: FileSelection): Promise<{ directories: string[]; files: LocalFile[] }> {
  const root = path.resolve(localRoot);
  // An explicit list of files is used as is, `exclude` only applies to patterns
  const entries = Array.isArray(files)
    ? files
    : await glob(files, {
        cwd: root,
        ignore: exclude,
        dot: true,
        onlyFiles: false,
        expandDirectories: false,
      });

  const directories: string[] = [];
  const uploads: LocalFile[] = [];

  for (const entry of entries) {
    const local = path.resolve(root, entry);
    const relative = toPosix(path.relative(root, local));
    if ((await stat(local)).isDirectory()) {
      directories.push(relative);
    } else {
      uploads.push({ local, relative });
    }
  }

  // Parents have to exist before their children are created
  directories.sort();

  return { directories, files: uploads };
}

export const remotePath = (remoteRoot: string, relative: string) =>
  path.posix.join(remoteRoot, relative);
