import path from 'node:path';
import { Client } from 'basic-ftp';
import { collectFiles, remotePath } from './files.ts';

export interface FtployOptions {
  host: string;
  port?: number;
  username?: string;
  password?: string;
  /** Glob pattern or explicit list of files (relative to `localRoot`) */
  files?: string | string[];
  localRoot?: string;
  remoteRoot?: string;
  /** Glob patterns to ignore (only applied when `files` is a pattern) */
  exclude?: string | string[];
  /** `true` for explicit FTPS (AUTH TLS), `'implicit'` for implicit FTPS */
  secure?: boolean | 'implicit';
}

export interface FtployResult {
  directories: string[];
  files: string[];
}

export async function ftploy(opts: FtployOptions): Promise<FtployResult> {
  const options = {
    port: opts.secure === 'implicit' ? 990 : 21,
    files: '**/*',
    localRoot: process.cwd(),
    remoteRoot: '/',
    ...opts,
  };

  const { directories, files } = await collectFiles(options);
  const client = new Client();

  try {
    await client.access({
      host: options.host,
      port: options.port,
      user: options.username,
      password: options.password,
      secure: options.secure,
    });

    // `ensureDir` changes the working directory, so all remote paths are
    // resolved against the initial one up front
    const remoteRoot = path.posix.resolve(
      await client.pwd(),
      options.remoteRoot,
    );

    for (const directory of ['', ...directories]) {
      await client.ensureDir(remotePath(remoteRoot, directory));
    }
    for (const file of files) {
      await client.uploadFrom(
        file.local,
        remotePath(remoteRoot, file.relative),
      );
    }
  } finally {
    client.close();
  }

  return { directories, files: files.map((file) => file.relative) };
}

export default ftploy;
