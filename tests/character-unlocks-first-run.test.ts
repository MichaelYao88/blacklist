// @vitest-environment happy-dom
import { beforeAll, describe, expect, it } from 'vitest';
import { readMeta } from '../src/ui/store';

describe('a brand-new player starting their first run', () => {
  beforeAll(async () => {
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div>';
    await import('../src/ui/app');
  });

  it('keeps only the three starters and is never grandfathered', () => {
    const root = document.getElementById('app') as HTMLElement;
    root.querySelector<HTMLElement>('[data-action="new-run"]')!.click();
    expect(localStorage.getItem('blacklist.run.v1')).not.toBeNull();
    expect(new Set(readMeta().characters)).toEqual(new Set(['runner', 'shotcaller', 'farmer']));
    expect(readMeta().characters).toHaveLength(3);
    expect(JSON.parse(localStorage.getItem('blacklist.meta.v1')!).unlockVersion).toBe(2);
  });
});
