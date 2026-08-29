import type { Backend } from "./backend.js";

let selectedBackend: Backend | null = null;

export const setBackend = (backend: Backend): void => {
  selectedBackend = backend;
};

export const getBackend = (): Backend => {
  if (!selectedBackend) {
    throw new Error("Backend not initialized");
  }
  return selectedBackend;
};
