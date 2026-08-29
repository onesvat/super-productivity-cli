import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { taskCommand } from '../../src/commands/index.js';

// commands/index.ts imports getBackend from lib/backend-registry.js (no import of
// index.ts), and index.ts's module-level run() is guarded to only execute when
// src/index.ts is the invoked entry point, so importing taskCommand here is safe.

describe('task update --parent/--clear-parent: fails fast, no network call', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let exitSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called');
    });
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('--parent prints the unsupported-operation error and exits 1 without calling fetch', async () => {
    await expect(
      taskCommand.parseAsync(['update', 'task-1', '--parent', 'task-2'], { from: 'user' })
    ).rejects.toThrow('process.exit called');

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(fetchMock).not.toHaveBeenCalled();
    const message = errorSpy.mock.calls[0][0] as string;
    expect(message).toContain('not supported by the Local REST API');
    expect(message).toContain('UNSUPPORTED_FIELD');
  });

  it('--clear-parent prints the unsupported-operation error and exits 1 without calling fetch', async () => {
    await expect(
      taskCommand.parseAsync(['update', 'task-1', '--clear-parent'], { from: 'user' })
    ).rejects.toThrow('process.exit called');

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
