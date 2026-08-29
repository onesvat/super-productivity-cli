import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// config.ts reads SP_CLI_CONFIG_DIR into a module-level constant at import time,
// so each test needs a fresh module instance after setting the env var — hence
// vi.resetModules() + a dynamic import per test rather than one static import.
describe('config: API token', () => {
  let configDir: string;
  const ORIGINAL_ENV_DIR = process.env.SP_CLI_CONFIG_DIR;
  const ORIGINAL_ENV_TOKEN = process.env.SP_API_TOKEN;

  beforeEach(() => {
    configDir = mkdtempSync(join(tmpdir(), 'sp-cli-config-test-'));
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


  it('persists and retrieves a token via setApiToken/getApiToken', async () => {
    const { setApiToken, getApiToken } = await import('../../src/lib/config.js');
    await setApiToken('stored-token');
    expect(await getApiToken()).toBe('stored-token');
  });

  it('clearApiToken removes a stored token', async () => {
    const { setApiToken, getApiToken, clearApiToken } = await import('../../src/lib/config.js');
    await setApiToken('stored-token');
    await clearApiToken();
    expect(await getApiToken()).toBeNull();
  });

  it('writes the config file with restrictive 0600 permissions', async () => {
    const { setApiToken } = await import('../../src/lib/config.js');
    await setApiToken('stored-token');
    const stat = statSync(join(configDir, 'config.json'));
    expect(stat.mode & 0o777).toBe(0o600);
  });

  it('resolveApiToken prefers the CLI flag over the env var and stored config', async () => {
    const { setApiToken, resolveApiToken } = await import('../../src/lib/config.js');
    await setApiToken('config-token');
    process.env.SP_API_TOKEN = 'env-token';
    expect(await resolveApiToken('flag-token')).toBe('flag-token');
  });

  it('resolveApiToken prefers the env var over stored config when no flag is given', async () => {
    const { setApiToken, resolveApiToken } = await import('../../src/lib/config.js');
    await setApiToken('config-token');
    process.env.SP_API_TOKEN = 'env-token';
    expect(await resolveApiToken(undefined)).toBe('env-token');
  });

  it('resolveApiToken falls back to stored config when no flag or env var is given', async () => {
    const { setApiToken, resolveApiToken } = await import('../../src/lib/config.js');
    await setApiToken('config-token');
    expect(await resolveApiToken(undefined)).toBe('config-token');
  });

  it('resolveApiToken returns null when no source provides a token', async () => {
    const { resolveApiToken } = await import('../../src/lib/config.js');
    expect(await resolveApiToken(undefined)).toBeNull();
  });
});
