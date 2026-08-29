#!/usr/bin/env node
import { Command } from "commander";
import {
  loginCommand,
  logoutCommand,
  encryptKeyCommand,
  apiTokenCommand,
  statusCommand,
  taskCommand,
  projectCommand,
  counterCommand,
  tagCommand,
  noteCommand,
  stateCommand,
} from "./commands/index.js";
import { getDropboxConfig } from "./lib/config.js";
import { setBackend } from "./lib/backend-registry.js";
import { createApiBackend } from "./lib/api-backend.js";
import { DropboxBackend } from "./lib/dropbox-backend.js";
import type { Backend } from "./lib/backend.js";
import { checkHealth, DEFAULT_API_URL } from "./lib/api-client.js";
import { readFileSync, realpathSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const VERSION = JSON.parse(readFileSync(join(__dirname, "../package.json"), "utf-8")).version;


export const detectBackend = async (options: { dropbox?: boolean; api?: string; token?: string }): Promise<Backend> => {
  if (options.dropbox) {
    return new DropboxBackend();
  }
  
  const apiUrl = options.api || process.env.SP_API_URL || DEFAULT_API_URL;
  
  if (options.api) {
    return await createApiBackend(apiUrl, options.token);
  }
  
  const isApiAvailable = await checkHealth(apiUrl);
  
  if (isApiAvailable) {
    return await createApiBackend(apiUrl, options.token);
  }
  
  return new DropboxBackend();
};

const program = new Command();

program
  .name("sp")
  .description("Super Productivity CLI - Access your tasks from the command line")
  .version(VERSION)
  .option("--dropbox", "Force use Dropbox backend (read-only)")
  .option("--api [url]", "Use Local REST API backend (full read-write)", DEFAULT_API_URL)
  .option("--token <token>", "Local REST API access token (overrides SP_API_TOKEN and stored config)")
  .hook("preAction", async (thisCommand, actionCommand) => {
    const NO_BACKEND_COMMANDS: Record<string, true> = { login: true, logout: true, "encrypt-key": true, "api-token": true };
    if (NO_BACKEND_COMMANDS[actionCommand.name()]) {
      return;
    }
    
    const options = thisCommand.opts();
    try {
      setBackend(await detectBackend(options));
    } catch (e) {
      console.error(`Error initializing backend: ${e instanceof Error ? e.message : e}`);
      process.exit(1);
    }
  });

program.addCommand(loginCommand);
program.addCommand(logoutCommand);
program.addCommand(encryptKeyCommand);
program.addCommand(apiTokenCommand);
program.addCommand(statusCommand);
program.addCommand(taskCommand);
program.addCommand(projectCommand);
program.addCommand(counterCommand);
program.addCommand(tagCommand);
program.addCommand(noteCommand);
program.addCommand(stateCommand);

const run = async () => {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    const config = await getDropboxConfig();
    if (!config?.accessToken) {
      console.log("Not logged in to Dropbox. Run 'sp login' to authenticate.");
    } else {
      console.log("Logged in to Dropbox.");
      if (config.encryptKey) {
        console.log("Encryption key is set.");
      }
    }
    
    try {
      const isApiAvailable = await checkHealth(DEFAULT_API_URL);
      if (isApiAvailable) {
        console.log("Local REST API available at", DEFAULT_API_URL);
      }
    } catch {
      // API not available, silently skip
    }
    
    program.help();
    return;
  }

  await program.parseAsync();
};

const isEntryPoint = (() => {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isEntryPoint) {
  run();
}