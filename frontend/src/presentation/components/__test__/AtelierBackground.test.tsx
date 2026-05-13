// US1: ヒーロー周辺の装飾レイヤー (FR-003 / FR-017)
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { AtelierBackground } from '../AtelierBackground';

function countSvgs(container: HTMLElement): number {
  return container.querySelectorAll('svg').length;
}

describe('AtelierBackground', () => {
  it('marks the wrapper as aria-hidden so screen readers skip it', () => {
    const { getByTestId } = render(
      <AtelierBackground data-testid="bg" density="medium" />,
    );
    expect(getByTestId('bg').getAttribute('aria-hidden')).toBe('true');
  });

  it('renders at least 2 motif SVGs at density="low" (FR-005 minimum)', () => {
    const { container } = render(<AtelierBackground density="low" />);
    expect(countSvgs(container)).toBeGreaterThanOrEqual(2);
  });

  it('renders strictly more motifs as density increases (low < medium < high)', () => {
    const { container: lowC } = render(<AtelierBackground density="low" />);
    const { container: midC } = render(<AtelierBackground density="medium" />);
    const { container: hiC } = render(<AtelierBackground density="high" />);
    expect(countSvgs(midC)).toBeGreaterThan(countSvgs(lowC));
    expect(countSvgs(hiC)).toBeGreaterThan(countSvgs(midC));
  });

  it('all motif SVGs inherit aria-hidden="true"', () => {
    const { container } = render(<AtelierBackground density="high" />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
    svgs.forEach((svg) => {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
    });
  });
});
