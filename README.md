# FTPloy

> A simple (CLI) tool to deploy stuff via FTP

[![CI](https://github.com/rasshofer/ftploy/actions/workflows/ci.yml/badge.svg)](https://github.com/rasshofer/ftploy/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ftploy.svg)](https://www.npmjs.com/package/ftploy)

(Check out [sftploy](https://www.npmjs.com/package/sftploy) for SFTP deployments.)

## Requirements

Node.js 22 (22.22.2 or newer), 24 (24.15.0 or newer) or 26+.

## Usage

```shell
npm install --save-dev ftploy
```

```js
import { ftploy } from 'ftploy';

try {
  const { files } = await ftploy({
    username: 'john',
    password: 'abc123',
    host: 'example.com',
    port: 21,
    secure: true,
    localRoot: './build',
    remoteRoot: '/www/example.com/',
    exclude: ['.git/**'],
  });
  console.log(`Deployed ${files.length} files.`);
} catch (error) {
  console.error('Deployment failed.', error);
}
```

The package ships TypeScript types (`FtployOptions`, `FtployResult`).

## CLI

```shell
npm install -g ftploy
```

```shell
$ ftploy
```

The following options may be stored within a `ftploy.json` file in the root of your project or passed as parameters or environment variables (prefixed using `FTPLOY_`). Parameters take precedence over environment variables, which take precedence over `ftploy.json`. For example, your username and password may be provided in the following three ways.

### `ftploy.json` file

```json
{
  "username": "john",
  "password": "abc123"
}
```

### Parameters

```shell
$ ftploy --username="john" --password="abc123"
```

Parameters may be written in camel case or kebab case (e.g. `--localRoot` or `--local-root`).

### Environment variables

```shell
$ FTPLOY_USERNAME="john" FTPLOY_PASSWORD="abc123" ftploy
```

## Options

### `username`

The FTP username.

### `password`

The FTP password. In case no password is provided, the CLI will prompt you for it.

### `host`

The FTP host.

### `port`

The FTP port.

Default: `21` (`990` if `secure` is `implicit`)

### `secure`

Whether to use FTPS. `true` uses explicit FTPS (the connection is upgraded via `AUTH TLS`, supported by most servers), `implicit` uses legacy implicit FTPS. On the CLI, `--secure` without a value is the same as `--secure=true`.

The server’s certificate is verified. If it is signed by a private CA, pass it to Node.js via the `NODE_EXTRA_CA_CERTS` environment variable.

Default: `false`

### `files`

An array of files or a glob pattern to select files to upload.

Default: `**/*` (= glob pattern for all files and directories within the provided `localRoot`; see below)

### `localRoot`

The local directory whose contents FTPloy will upload.

Default: `process.cwd()` (= the directory you’re running the CLI in)

### `remoteRoot`

The remote directory where FTPloy will upload the contents to. Relative paths are resolved against the directory the FTP server starts the session in.

Default: `/`

### `exclude`

Certain files (matching the respective glob patterns) that shall be ignored by FTPloy. In most cases, you may want to exclude your `.git` directory or directories like `node_modules`.

If you’re using an array of files instead of a glob pattern within the `files` option, `exclude` will be ignored.

#### Examples

```shell
$ ftploy --exclude="*.jpg" --exclude="*.png" --exclude="node_modules/**"
```

```json
{
  "exclude": ["*.jpg", "*.png"]
}
```

## Changelog

- 0.0.4
  - Create remote root directory as well in case it does not exist yet
  - Update dependencies
- 0.0.3
  - Include dot files during deployments
- 0.0.2
  - Add shebang
  - Update dependencies
- 0.0.1
  - Initial version

## License

Copyright (c) 2016 [Thomas Rasshofer](https://thomasrasshofer.com/)  
Licensed under the MIT license.

See LICENSE for more info.
