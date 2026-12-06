import { describe, it, expect } from 'vitest';

import {
  DEFAULT_BADGE_OPTIONS,
  LAYOUT_LOOKS,
  SAMPLE_BADGE_VALUES,
  STAR,
  badgeLabels,
  layoutHasBackground,
  layoutPatch,
  layoutUsesCorner,
  resolveBadges,
} from './badges';

describe('badgeLabels', () => {
  it('keeps only the ticked badges, in display order', () => {
    expect(badgeLabels(DEFAULT_BADGE_OPTIONS, SAMPLE_BADGE_VALUES)).toEqual(['4K', 'HEVC', '7.1']);
    expect(
      badgeLabels({ ...DEFAULT_BADGE_OPTIONS, show_audio_codec: true }, SAMPLE_BADGE_VALUES)
    ).toEqual(['4K', 'HEVC', 'TRUEHD', '7.1']);
  });

  it('adds the score last, marked for its star, only when asked', () => {
    const scored = { ...DEFAULT_BADGE_OPTIONS, show_score: true };

    expect(badgeLabels(scored, SAMPLE_BADGE_VALUES)).toEqual(['4K', 'HEVC', '7.1', `${STAR}8.4`]);
    expect(badgeLabels(scored, { resolution: '4K', score: null })).toEqual(['4K']);
  });

  it('skips a badge the item has nothing to say for', () => {
    expect(
      badgeLabels(DEFAULT_BADGE_OPTIONS, { resolution: '1080p', video_codec: null })
    ).toEqual(['1080p']);
  });
});

describe('defaults', () => {
  it('leaves badges off until someone asks for them', () => {
    expect(DEFAULT_BADGE_OPTIONS.enabled).toBe(false);
  });
});

describe('layoutUsesCorner', () => {
  it('is true only for the layouts that sit in a corner', () => {
    expect(['pills', 'ghost', 'tabs'].every((l) => layoutUsesCorner(l as never))).toBe(true);
    expect(layoutUsesCorner('band')).toBe(false);
    expect(layoutUsesCorner('title')).toBe(false);
  });
});

describe('layoutPatch', () => {
  it("brings the layout's own look with it, so a white tab never gets white text", () => {
    expect(layoutPatch('tabs')).toEqual({ layout: 'tabs', ...LAYOUT_LOOKS.tabs });
    expect(layoutPatch('ghost')).toMatchObject({ text_opacity: 0.2, background_opacity: 0.4 });
  });

  it('leaves the sizes alone, since they mean the same thing in every layout', () => {
    expect(layoutPatch('band')).not.toHaveProperty('text_size');
    expect(layoutPatch('band')).not.toHaveProperty('background_size');
  });
});

describe('layoutHasBackground', () => {
  it('is false only for the line under the title', () => {
    expect(layoutHasBackground('title')).toBe(false);
    expect(layoutHasBackground('pills')).toBe(true);
  });
});

describe('resolveBadges', () => {
  const base = { ...DEFAULT_BADGE_OPTIONS, text_size: 1.3 };

  it('keeps the base when nothing is stored', () => {
    expect(resolveBadges(base, null)).toBe(base);
  });

  it('fills what a stored bag leaves out from its own layout, not from the base', () => {
    const resolved = resolveBadges(base, { enabled: true, layout: 'tabs' });

    expect(resolved).toMatchObject({ enabled: true, layout: 'tabs', ...LAYOUT_LOOKS.tabs });
    expect(resolved.text_size).toBe(1.3);
  });

  it('translates a bag saved with one opacity the way the backend does', () => {
    const ghost = resolveBadges(base, { layout: 'ghost', opacity: 0.5 });
    const pills = resolveBadges(base, { layout: 'pills', opacity: 0.5 });

    expect(ghost).toMatchObject({ text_opacity: 0.5, background_opacity: 0.7 });
    expect(pills.text_opacity).toBe(0.5);
    expect(pills.background_opacity).toBeCloseTo(0.37);
    expect(pills).not.toHaveProperty('opacity');
  });
});
