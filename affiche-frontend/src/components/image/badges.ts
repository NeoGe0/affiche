import type { BadgeLayout, BadgeOptions } from '../../types';

export interface BadgeValues {
  resolution?: string | null;
  video_codec?: string | null;
  audio_codec?: string | null;
  audio_channels?: string | null;

  score?: string | null;
}

export const STAR = '\u2605';

type LayoutLook = Pick<
  BadgeOptions,
  'text_color' | 'text_opacity' | 'background_color' | 'background_opacity'
>;

export const LAYOUT_LOOKS: Record<BadgeLayout, LayoutLook> = {
  pills: { text_color: '#FFFFFF', text_opacity: 1, background_color: '#0A0C10', background_opacity: 0.74 },
  ghost: { text_color: '#FFFFFF', text_opacity: 0.2, background_color: '#000000', background_opacity: 0.4 },
  band: { text_color: '#FFFFFF', text_opacity: 1, background_color: '#080A0E', background_opacity: 0.8 },
  title: { text_color: '#E4E7EC', text_opacity: 1, background_color: '#000000', background_opacity: 0 },
  tabs: { text_color: '#10151C', text_opacity: 1, background_color: '#FFFFFF', background_opacity: 1 },
};

export const DEFAULT_BADGE_OPTIONS: BadgeOptions = {
  enabled: false,
  layout: 'pills',
  corner: 'left',
  ...LAYOUT_LOOKS.pills,
  text_size: 1,
  background_size: 1,
  show_resolution: true,
  show_video_codec: true,
  show_audio_codec: false,
  show_audio_channels: true,
  show_score: false,
};

export const SAMPLE_BADGE_VALUES: BadgeValues = {
  resolution: '4K',
  video_codec: 'HEVC',
  audio_codec: 'TRUEHD',
  audio_channels: '7.1',
  score: '8.4',
};

export const BADGE_LAYOUTS: { value: BadgeLayout; label: string }[] = [
  { value: 'pills', label: 'Corner pills' },
  { value: 'ghost', label: 'Faint text' },
  { value: 'band', label: 'Top band' },
  { value: 'title', label: 'Under the title' },
  { value: 'tabs', label: 'Top tabs' },
];

export function badgeLabels(options: BadgeOptions, values: BadgeValues): string[] {
  const candidates: [boolean, string | null | undefined][] = [
    [options.show_resolution, values.resolution],
    [options.show_video_codec, values.video_codec],
    [options.show_audio_codec, values.audio_codec],
    [options.show_audio_channels, values.audio_channels],
    [options.show_score, values.score ? STAR + values.score : null],
  ];
  return candidates.flatMap(([shown, label]) => (shown && label ? [label] : []));
}

export function layoutUsesCorner(layout: BadgeLayout): boolean {
  return layout === 'pills' || layout === 'ghost' || layout === 'tabs';
}

export function layoutHasBackground(layout: BadgeLayout): boolean {
  return layout !== 'title';
}

export function layoutPatch(layout: BadgeLayout): Partial<BadgeOptions> {
  return { layout, ...LAYOUT_LOOKS[layout] };
}

export function resolveBadges(
  base: BadgeOptions,
  stored?: Record<string, unknown> | null
): BadgeOptions {
  if (!stored) return base;
  const { opacity: legacy, ...bag } = stored as Partial<BadgeOptions> & { opacity?: number | null };
  const layout = bag.layout ?? base.layout;
  const look = LAYOUT_LOOKS[layout];
  const scaled = (value: number, ghost: number) =>
    legacy == null ? value : layout === 'ghost' ? ghost : value * legacy;
  return {
    ...base,
    ...bag,
    layout,
    text_color: bag.text_color ?? look.text_color,
    background_color: bag.background_color ?? look.background_color,
    text_opacity: bag.text_opacity ?? scaled(look.text_opacity, legacy ?? 0),
    background_opacity:
      bag.background_opacity ?? scaled(look.background_opacity, Math.min(0.7, (legacy ?? 0) * 2)),
  };
}
