import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LoadingIndicator } from '../LoadingIndicator';

describe('LoadingIndicator', () => {
  it('renders role="status" with aria-busy="true"', () => {
    render(<LoadingIndicator />);
    const el = screen.getByRole('status');
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.textContent).toBe('読み込み中…');
  });

  it('accepts a custom label', () => {
    render(<LoadingIndicator label="保存中…" />);
    expect(screen.getByRole('status').textContent).toBe('保存中…');
  });
});
