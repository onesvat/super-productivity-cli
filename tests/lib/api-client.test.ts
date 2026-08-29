import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiGet, apiPost, apiPatch, apiDelete, checkHealth } from '../../src/lib/api-client.js';

const jsonResponse = (body: unknown, ok = true) =>
  Promise.resolve({
    ok,
    status: ok ? 200 : 400,
    json: () => Promise.resolve(body),
  } as Response);

describe('api-client authorization header', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockImplementation(() => jsonResponse({ ok: true, data: {} }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('apiGet sends Authorization: Bearer <token> when a token is supplied', async () => {
    await apiGet('http://127.0.0.1:3876', '/tasks', undefined, 'sekrit-token');
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer sekrit-token');
  });

  it('apiGet omits the Authorization header when no token is supplied', async () => {
    await apiGet('http://127.0.0.1:3876', '/tasks');
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Authorization']).toBeUndefined();
  });

  it('apiPost sends Authorization: Bearer <token> when a token is supplied', async () => {
    await apiPost('http://127.0.0.1:3876', '/tasks', { title: 'x' }, 'sekrit-token');
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer sekrit-token');
  });

  it('apiPatch sends Authorization: Bearer <token> when a token is supplied', async () => {
    await apiPatch('http://127.0.0.1:3876', '/tasks/1', { title: 'x' }, 'sekrit-token');
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer sekrit-token');
  });

  it('apiDelete sends Authorization: Bearer <token> when a token is supplied', async () => {
    await apiDelete('http://127.0.0.1:3876', '/tasks/1', 'sekrit-token');
    const headers = fetchMock.mock.calls[0][1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer sekrit-token');
  });

  it('checkHealth never sends an Authorization header, even when called alongside authenticated requests', async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse({ ok: true, data: { server: 'sp', rendererReady: true } })
    );
    await checkHealth('http://127.0.0.1:3876');
    const headers = (fetchMock.mock.calls[0][1].headers ?? {}) as Record<string, string>;
    expect(headers['Authorization']).toBeUndefined();
    expect(fetchMock.mock.calls[0][1].headers).toBeUndefined();
  });
});
