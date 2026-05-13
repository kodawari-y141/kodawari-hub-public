import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import { App } from './App';

describe('App routing + auth bootstrap', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.history.replaceState({}, '', '/');
  });

  it('shows TopBar with "Kodawari Hub" once auth bootstrap resolves to unauthenticated', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: '' } }), { status: 401 })),
    );
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'トップへ' })).toBeInTheDocument();
    });
  });

  it('renders NotFoundPage on unknown path', async () => {
    window.history.replaceState({}, '', '/unknown');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: '' } }), { status: 401 })),
    );
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('ページが見つかりません')).toBeInTheDocument();
    });
  });
});
