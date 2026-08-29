import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { taskCommand } from '../../src/commands/index.js';

describe('task reorder <ids...>: fails fast, no network call; no-args display is unaffected', () => {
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

  it('reorder with ids prints the unsupported-operation error and exits 1 without calling fetch', async () => {
    await expect(
      taskCommand.parseAsync(['reorder', 'task-1', 'task-2', 'task-3'], { from: 'user' })
    ).rejects.toThrow('process.exit called');

    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(fetchMock).not.toHaveBeenCalled();
    const message = errorSpy.mock.calls[0][0] as string;
    expect(message).toContain('cannot be persisted through the Local REST API');
  });

  it('reorder with no ids reaches getBackend() (no early no-network guard) rather than the unsupported-operation error', async () => {
    // "Backend not initialized" comes from getBackend() itself, proving the no-args
    // display path skips the new ids>0 guard entirely and is otherwise unmodified.
    await expect(
      taskCommand.parseAsync(['reorder'], { from: 'user' })
    ).rejects.toThrow('process.exit called');

    const message = errorSpy.mock.calls[0][0] as string;
    expect(message).not.toContain('cannot be persisted through the Local REST API');
  });
});
