import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { KodawariCard } from '../KodawariCard';

const sample = { id: 'k1', nickname: 'やまだ', frontText: '表テキスト', backText: '裏テキスト' };

describe('KodawariCard', () => {
  it('initially shows frontText and aria-pressed=false', () => {
    render(<KodawariCard card={sample} />);
    expect(screen.getByText('表テキスト')).toBeInTheDocument();
    const btn = screen.getByRole('button');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
  });

  it('toggles aria-pressed on click', async () => {
    const user = userEvent.setup();
    render(<KodawariCard card={sample} />);
    const btn = screen.getByRole('button');
    await user.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles via Enter key (native <button> activation)', async () => {
    const user = userEvent.setup();
    render(<KodawariCard card={sample} />);
    const btn = screen.getByRole('button');
    btn.focus();
    await user.keyboard('{Enter}');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles via Space key (native <button> activation)', async () => {
    const user = userEvent.setup();
    render(<KodawariCard card={sample} />);
    const btn = screen.getByRole('button');
    btn.focus();
    await user.keyboard(' ');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('renders both front and back text (back hidden via CSS backface-visibility)', () => {
    render(<KodawariCard card={sample} />);
    expect(screen.getByText('表テキスト')).toBeInTheDocument();
    expect(screen.getByText('裏テキスト')).toBeInTheDocument();
    expect(screen.getByText(/やまだ/)).toBeInTheDocument();
  });

  // 004-design-brushup FR-012: ホバー / フォーカス時の視覚反応
  it('applies hover-shadow utility class for FR-012 hover feedback', () => {
    render(<KodawariCard card={sample} />);
    const btn = screen.getByRole('button');
    // hover: で始まる Tailwind ユーティリティ（影系）が付与されていること
    expect(btn.className).toMatch(/hover:shadow/);
  });

  it('applies focus-visible:ring utility class for FR-012 keyboard focus feedback', () => {
    render(<KodawariCard card={sample} />);
    const btn = screen.getByRole('button');
    expect(btn.className).toMatch(/focus-visible:ring/);
  });
});
