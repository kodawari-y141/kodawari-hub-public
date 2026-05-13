import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GlassPanel } from '../GlassPanel';

describe('GlassPanel', () => {
  it('renders children inside the panel', () => {
    render(
      <GlassPanel>
        <p>こんにちは</p>
      </GlassPanel>,
    );
    expect(screen.getByText('こんにちは')).toBeInTheDocument();
  });

  it('does not assign role / aria-label by default (pure styling wrapper)', () => {
    render(
      <GlassPanel data-testid="glass">
        <span>inner</span>
      </GlassPanel>,
    );
    const el = screen.getByTestId('glass');
    expect(el.getAttribute('role')).toBeNull();
    expect(el.getAttribute('aria-label')).toBeNull();
  });

  it('applies kh-glass class when theme is light (default)', () => {
    render(
      <GlassPanel data-testid="glass">
        <span>inner</span>
      </GlassPanel>,
    );
    expect(screen.getByTestId('glass').className).toMatch(/kh-glass(?!-)/);
  });

  it('applies kh-glass-tinted class when theme="tinted"', () => {
    render(
      <GlassPanel data-testid="glass" theme="tinted">
        <span>inner</span>
      </GlassPanel>,
    );
    expect(screen.getByTestId('glass').className).toMatch(/kh-glass-tinted/);
  });

  it('applies kh-glass-deep class when theme="deep"', () => {
    render(
      <GlassPanel data-testid="glass" theme="deep">
        <span>inner</span>
      </GlassPanel>,
    );
    expect(screen.getByTestId('glass').className).toMatch(/kh-glass-deep/);
  });

  it('merges additional className from props', () => {
    render(
      <GlassPanel data-testid="glass" className="p-6">
        <span>inner</span>
      </GlassPanel>,
    );
    expect(screen.getByTestId('glass').className).toContain('p-6');
  });
});
