import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/style.css', 'utf8');

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!match) throw new Error(`Missing CSS rule for ${selector}`);
  return match[1];
}

function relativeLuminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  const linear = channels.map((channel) => (
    channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  ));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe('ruled-out contrast', () => {
  it('uses a token that clears 4.5:1 on absent keys and absent tiles', () => {
    const token = /--ruled-out-ink:\s*(#[0-9a-fA-F]{6});/.exec(css)?.[1];
    expect(token).toBeDefined();
    expect(contrast(token!, '#17131f')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token!, '#201b2a')).toBeGreaterThanOrEqual(4.5);
    expect(ruleBody('.key.absent')).toMatch(/color:\s*var\(--ruled-out-ink\)/);
    expect(ruleBody('.tile.absent')).toMatch(/color:\s*var\(--ruled-out-ink\)/);
  });

  it('renders larger, opaque light-badge tile marks on correct and present tiles', () => {
    const shared = /\.tile\.correct \.tile-mark,\s*\.tile\.present \.tile-mark\s*\{([^}]*)\}/.exec(css)?.[1];
    expect(shared).toBeDefined();
    expect(shared).toMatch(/font-size:\s*0\.7[4-9]rem/);
    expect(shared).toMatch(/font-weight:\s*900/);
    expect(shared).toMatch(/opacity:\s*1/);
    expect(shared).toMatch(/background:\s*#f2f0f5/);
    expect(css).toMatch(/\.tile\.correct \.tile-mark \{\s*color:\s*#06140c;/);
    expect(css).toMatch(/\.tile\.present \.tile-mark \{\s*color:\s*#191204;/);
    expect(contrast('#06140c', '#f2f0f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#191204', '#f2f0f5')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('damage tutorial and phone fit CSS contracts', () => {
  it('styles the tutorial rules as brighter scannable bullets', () => {
    const rules = ruleBody('.damage-tutorial .damage-rules');
    expect(rules).toMatch(/color:\s*var\(--ink\)/);
    expect(rules).toMatch(/padding-left:\s*1\.25em/);
    expect(ruleBody('.damage-tutorial .damage-rules li')).toMatch(/line-height:\s*1\.45/);
    expect(ruleBody('.damage-tutorial .damage-rules li::marker')).toMatch(/color:\s*var\(--gold\)/);
  });

  it('sizes phone tiles and keys from dvh and supports six-letter boards', () => {
    const layout = ruleBody('.layout.is-phone-fight');
    expect(layout).toMatch(/--phone-key-h:\s*clamp\([^)]*dvh/);
    expect(layout).toMatch(/--phone-tile-h:[^;]*100dvh/);
    const board = ruleBody('.layout.is-phone-fight .board');
    expect(board).toMatch(/--phone-tile-w:/);
    expect(board).toMatch(/var\(--phone-tile-h\)/);
    expect(ruleBody('.layout.is-phone-fight .board.word-6')).toMatch(/--phone-tile-w/);
    expect(ruleBody('.layout.is-phone-fight .key')).toMatch(/height:\s*var\(--phone-key-h\)/);
  });

  it('turns off arena hit motion under prefers-reduced-motion', () => {
    const reduced = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/g)]
      .map((match) => match[1])
      .join('\n');
    expect(reduced).toContain('.arena-hit .arena-hit-attacker');
    expect(reduced).toContain('.arena-hit-target .character-sprite');
    expect(reduced).toContain('.mini-player.vitals-hit .big-hp');
    expect(reduced).toContain('.arena-pop');
    expect(reduced).toMatch(/animation:\s*none/);
  });
});
