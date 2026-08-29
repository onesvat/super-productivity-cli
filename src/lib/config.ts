import { existsSync, mkdirSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";

const CONFIG_DIR =
  process.env.SP_CLI_CONFIG_DIR || join(homedir(), ".config/super-productivity-cli");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export interface DropboxConfig {
  accessToken: string;
  refreshToken: string;
  encryptKey?: string;
}

export interface Config {
  dropbox?: DropboxConfig;
  apiToken?: string;
}

export const ensureConfigDir = (): void => {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true });
  }
};

export const loadConfig = async (): Promise<Config> => {
  ensureConfigDir();
  try {
    const content = await readFile(CONFIG_FILE, "utf-8");
    return JSON.parse(content);
  } catch {
    return {};
  }
};

export const saveConfig = async (config: Config): Promise<void> => {
  ensureConfigDir();
  await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), { mode: 0o600 });
};

export const getDropboxConfig = async (): Promise<DropboxConfig | null> => {
  const config = await loadConfig();
  return config.dropbox || null;
};

export const setDropboxConfig = async (cfg: DropboxConfig): Promise<void> => {
  const config = await loadConfig();
  config.dropbox = cfg;
  await saveConfig(config);
};

export const clearDropboxTokens = async (): Promise<void> => {
  const config = await loadConfig();
  if (config.dropbox) {
    config.dropbox.accessToken = "";
    config.dropbox.refreshToken = "";
    await saveConfig(config);
  }
};

export const setEncryptKey = async (key: string): Promise<void> => {
  const config = await loadConfig();
  if (!config.dropbox) {
    config.dropbox = { accessToken: "", refreshToken: "", encryptKey: key };
  } else {
    config.dropbox.encryptKey = key;
  }
  await saveConfig(config);
};

export const clearEncryptKey = async (): Promise<void> => {
  const config = await loadConfig();
  if (config.dropbox) {
    delete config.dropbox.encryptKey;
    await saveConfig(config);
  }
};

export const getApiToken = async (): Promise<string | null> => {
  const config = await loadConfig();
  return config.apiToken || null;
};

export const setApiToken = async (token: string): Promise<void> => {
  const config = await loadConfig();
  config.apiToken = token;
  await saveConfig(config);
};

export const clearApiToken = async (): Promise<void> => {
  const config = await loadConfig();
  if (config.apiToken) {
    delete config.apiToken;
    await saveConfig(config);
  }
};

export const NO_API_TOKEN_ERROR =
  "No Local REST API access token configured. Set --token, the SP_API_TOKEN environment variable, " +
  "or run 'sp api-token <token>' to store one. Find your token in the app under Settings → Misc → Access Token.";

/**
 * Resolve the Local REST API access token, in precedence order:
 * (1) the --token CLI flag, (2) the SP_API_TOKEN env var, (3) the persisted config file.
 */
export const resolveApiToken = async (cliToken?: string): Promise<string | null> => {
  if (cliToken) return cliToken;
  if (process.env.SP_API_TOKEN) return process.env.SP_API_TOKEN;
  return await getApiToken();
};