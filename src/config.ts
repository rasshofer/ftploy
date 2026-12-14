import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import type { FtployOptions } from './index.ts';

const keys = [
  'username',
  'password',
  'host',
  'port',
  'files',
  'localRoot',
  'remoteRoot',
  'exclude',
  'secure',
] as const;

type Key = (typeof keys)[number];
type RawValue = string | string[] | number | boolean | undefined;

const multiple = new Set<Key>(['files', 'exclude']);

const kebabCase = (key: string) =>
  key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
const snakeCase = (key: string) => kebabCase(key).replace(/-/g, '_');

function parseSecure(value: RawValue): FtployOptions['secure'] {
  switch (String(value).toLowerCase()) {
    case 'true':
      return true;
    case 'false':
      return false;
    case 'implicit':
      return 'implicit';
    default:
      throw new Error(
        `Invalid value for "secure": ${String(value)} (expected true, false or implicit)`,
      );
  }
}

function fromArgs(argv: string[]): Partial<Record<Key, RawValue>> {
  const options: Record<string, { type: 'string'; multiple?: boolean }> = {};
  for (const key of keys) {
    const definition = { type: 'string' as const, multiple: multiple.has(key) };
    options[key] = definition;
    options[kebabCase(key)] = definition;
  }
  const { values } = parseArgs({
    // `--secure` may be passed without a value
    args: argv.map((arg) => (arg === '--secure' ? '--secure=true' : arg)),
    options,
    allowPositionals: false,
  });
  const result: Partial<Record<Key, RawValue>> = {};
  for (const key of keys) {
    const value = values[key] ?? values[kebabCase(key)];
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

function fromEnv(
  env: NodeJS.ProcessEnv,
  prefix: string,
): Partial<Record<Key, RawValue>> {
  const result: Partial<Record<Key, RawValue>> = {};
  for (const key of keys) {
    const name = `${prefix}_${snakeCase(key)}`;
    const value = env[name.toUpperCase()] ?? env[name.toLowerCase()];
    if (value !== undefined && value !== '') {
      result[key] = value;
    }
  }
  return result;
}

function fromFile(file: string): Partial<Record<Key, RawValue>> {
  if (!existsSync(file)) {
    return {};
  }
  const data = JSON.parse(readFileSync(file, 'utf8')) as Record<
    string,
    RawValue
  >;
  const result: Partial<Record<Key, RawValue>> = {};
  for (const key of keys) {
    if (data[key] !== undefined) {
      result[key] = data[key];
    }
  }
  return result;
}

/**
 * Merges options from CLI arguments, environment variables and the
 * `ftploy.json` file (in that order of precedence)
 */
export function loadOptions({
  argv = process.argv.slice(2),
  env = process.env,
  cwd = process.cwd(),
} = {}): Partial<FtployOptions> {
  const merged = {
    ...fromFile(path.resolve(cwd, 'ftploy.json')),
    ...fromEnv(env, 'ftploy'),
    ...fromArgs(argv),
  };

  const options: Partial<FtployOptions> = {};
  for (const [key, value] of Object.entries(merged) as [Key, RawValue][]) {
    if (key === 'port') {
      options.port = Number(value);
    } else if (key === 'secure') {
      options.secure = parseSecure(value);
    } else if (key === 'files' || key === 'exclude') {
      // A single value is a glob pattern, several values are a list
      options[key] =
        Array.isArray(value) && value.length === 1
          ? value[0]
          : (value as string | string[]);
    } else {
      options[key] = String(value);
    }
  }
  if (options.localRoot) {
    options.localRoot = path.resolve(cwd, options.localRoot);
  }
  return options;
}
