import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// createApiBackend is the token gate detectBackend (src/index.ts) delegates to for
// every ApiBackend construction. Testing it here avoids importing src/index.ts,
// which unconditionally runs the CLI's commander program as a side effect of import.
// config.ts snapshots SP_CLI_CONFIG_DIR at import time, so reset modules per test.
describe('createApiBackend: token requirement', () => {
  let configDir: string;
  const ORIGINAL_ENV_DIR = process.env.SP_CLI_CONFIG_DIR;
  const ORIGINAL_ENV_TOKEN = process.env.SP_API_TOKEN;

  beforeEach(() => {
    configDir = mkdtempSync(join(tmpdir(), 'sp-cli-detect-backend-test-'));
    process.env.SP_CLI_CONFIG_DIR = configDir;
    delete process.env.SP_API_TOKEN;
    vi.resetModules();
  });

  afterEach(() => {
    rmSync(configDir, { recursive: true, force: true });
    if (ORIGINAL_ENV_DIR === undefined) delete process.env.SP_CLI_CONFIG_DIR;
    else process.env.SP_CLI_CONFIG_DIR = ORIGINAL_ENV_DIR;
    if (ORIGINAL_ENV_TOKEN === undefined) delete process.env.SP_API_TOKEN;
    else process.env.SP_API_TOKEN = ORIGINAL_ENV_TOKEN;
  });

  it('throws a clear error when no token is available from any source', async () => {
    const { createApiBackend } = await import('../../src/lib/api-backend.js');
    await expect(createApiBackend('http://127.0.0.1:3876')).rejects.toThrow(
      /No Local REST API access token configured/
    );
  });

  it('constructs an ApiBackend when given a --token flag value', async () => {
    const { createApiBackend } = await import('../../src/lib/api-backend.js');
    const backend = await createApiBackend('http://127.0.0.1:3876', 'flag-token');
    expect(backend.name).toBe('api');
  });

  it('constructs an ApiBackend when SP_API_TOKEN is set', async () => {
    process.env.SP_API_TOKEN = 'env-token';
    const { createApiBackend } = await import('../../src/lib/api-backend.js');
    const backend = await createApiBackend('http://127.0.0.1:3876');
    expect(backend.name).toBe('api');
  });

  it('constructs an ApiBackend when a token is stored in config', async () => {
    const { setApiToken } = await import('../../src/lib/config.js');
    await setApiToken('config-token');
    const { createApiBackend } = await import('../../src/lib/api-backend.js');
    const backend = await createApiBackend('http://127.0.0.1:3876');
    expect(backend.name).toBe('api');
  });
});
