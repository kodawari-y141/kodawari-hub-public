// 004-design-brushup: Memphis 装飾モチーフ (FR-003 / FR-017)。
// 9 種すべてについて以下を検証する：
//   (1) SVG 要素がレンダリングされる
//   (2) aria-hidden="true" が付与される (FR-017)
//   (3) color / size / rotate Props が反映される
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  MotifDisc,
  MotifHalfCircle,
  MotifRing,
  MotifPlus,
  MotifDiamond,
  MotifSquiggle,
  MotifZigzag,
  MotifTriangle,
  MotifGrid,
} from '..';

const motifs = [
  { name: 'MotifDisc', el: <MotifDisc data-testid="m" /> },
  { name: 'MotifHalfCircle', el: <MotifHalfCircle data-testid="m" /> },
  { name: 'MotifRing', el: <MotifRing data-testid="m" /> },
  { name: 'MotifPlus', el: <MotifPlus data-testid="m" /> },
  { name: 'MotifDiamond', el: <MotifDiamond data-testid="m" /> },
  { name: 'MotifSquiggle', el: <MotifSquiggle data-testid="m" /> },
  { name: 'MotifZigzag', el: <MotifZigzag data-testid="m" /> },
  { name: 'MotifTriangle', el: <MotifTriangle data-testid="m" /> },
  { name: 'MotifGrid', el: <MotifGrid data-testid="m" /> },
];

describe('Memphis motifs', () => {
  for (const { name, el } of motifs) {
    it(`${name}: renders an <svg> element`, () => {
      const { container } = render(el);
      expect(container.querySelector('svg')).toBeTruthy();
    });

    it(`${name}: has aria-hidden="true"`, () => {
      const { getByTestId } = render(el);
      expect(getByTestId('m').getAttribute('aria-hidden')).toBe('true');
    });
  }

  // Props 反映: 代表 1 種で（同じ実装基盤を共有するため）
  it('MotifDisc reflects color and size props', () => {
    const { getByTestId } = render(
      <MotifDisc data-testid="m" color="#123456" size={80} />,
    );
    const svg = getByTestId('m');
    expect(svg.getAttribute('width')).toBe('80');
    expect(svg.innerHTML).toMatch(/#123456/i);
  });

  it('MotifTriangle reflects rotate via inline style', () => {
    const { getByTestId } = render(
      <MotifTriangle data-testid="m" rotate={45} />,
    );
    const style = getByTestId('m').getAttribute('style') ?? '';
    expect(style).toMatch(/rotate\(45deg\)/);
  });

  it('MotifPlus reflects stroke width prop', () => {
    const { getByTestId } = render(<MotifPlus data-testid="m" stroke={5} />);
    // stroke-width 属性が svg path に付与されているか
    expect(getByTestId('m').innerHTML).toMatch(/stroke-width="5"/);
  });
});
