import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/dom';

import type { BadgeOptions, OverlayOptions, TextOptions } from '../../types';
import { DEFAULT_BADGE_OPTIONS, LAYOUT_LOOKS } from './badges';
import { PosterStyleControls } from './PosterStyleControls';

const capsOnly = vi.hoisted(() => ({ value: false }));
vi.mock('../../hooks/useCapsOnlyFont', () => ({
  useCapsOnlyFont: () => capsOnly.value,
}));

const TEXT: TextOptions = {
  enabled: true,
  font_name: 'Inter.ttf',
  font_color: '#FFFFFF',
  all_caps: true,
  min_font_ratio: 0.015,
  max_font_ratio: 0.1,
  max_width_ratio: 0.95,
  max_height_ratio: 0.167,
  text_offset_ratio: 0.143,
  border_padding_ratio: 0,
  gravity: 'south',
  stroke_enabled: false,
  stroke_color: '#000000',
  stroke_width_ratio: 0.02,
  line_spacing_ratio: 0,
  break_on_symbols: true,
  break_symbols: [' - '],
  auto_wrap: true,
  auto_wrap_threshold_ratio: 0.067,
};

function renderControls(text: Partial<TextOptions> = {}) {
  const onTextChange = vi.fn();
  render(
    <PosterStyleControls
      overlayOptions={{ border_enabled: true } as OverlayOptions}
      textOptions={{ ...TEXT, ...text }}
      onOverlayChange={vi.fn()}
      onTextChange={onTextChange}
      fonts={['Inter.ttf']}
    />
  );
  return onTextChange;
}

function renderOverlayControls(overlay: Partial<OverlayOptions> = {}) {
  const onOverlayChange = vi.fn();
  render(
    <PosterStyleControls
      overlayOptions={{ border_enabled: true, ...overlay } as OverlayOptions}
      textOptions={TEXT}
      onOverlayChange={onOverlayChange}
      onTextChange={vi.fn()}
      fonts={['Inter.ttf']}
    />
  );
  return onOverlayChange;
}

describe('PosterStyleControls groups', () => {
  it('opens the main groups and folds the optional ones', () => {
    renderOverlayControls();
    const group = (title: string) => screen.getByText(title, { selector: 'summary' }).closest('details');

    expect(group('Border')).toHaveAttribute('open');
    expect(group('Gradient')).toHaveAttribute('open');
    expect(group('Text')).toHaveAttribute('open');
    expect(group('Effects')).not.toHaveAttribute('open');
  });

  it('folds a group from its header', () => {
    renderOverlayControls();
    const summary = screen.getByText('Border', { selector: 'summary' });

    fireEvent.click(summary);

    expect(summary.closest('details')).not.toHaveAttribute('open');
  });
});

describe('PosterStyleControls gradient', () => {
  it('sends the solid band as a ratio of the poster height', () => {

    const onOverlayChange = renderOverlayControls();

    fireEvent.change(screen.getByLabelText('Solid height'), { target: { value: '35' } });

    expect(onOverlayChange).toHaveBeenCalledWith({ matte_height_ratio: 0.35 });
  });

  it('allows no solid band at all', () => {
    const onOverlayChange = renderOverlayControls({ matte_height_ratio: 0.35 });

    fireEvent.change(screen.getByLabelText('Solid height'), { target: { value: '0' } });

    expect(onOverlayChange).toHaveBeenCalledWith({ matte_height_ratio: 0 });
  });
});

describe('PosterStyleControls gradient direction', () => {
  it('sends the edge the matte grows from', () => {
    const onOverlayChange = renderOverlayControls({ gradient_direction: 'bottom' });

    fireEvent.change(screen.getByLabelText('Direction'), { target: { value: 'left' } });

    expect(onOverlayChange).toHaveBeenCalledWith({ gradient_direction: 'left' });
  });
});

describe('PosterStyleControls line layout', () => {
  it('sends line spacing as a ratio of the font size', () => {
    const onTextChange = renderControls();

    fireEvent.change(screen.getByLabelText('Line spacing'), { target: { value: '40' } });

    expect(onTextChange).toHaveBeenCalledWith({ line_spacing_ratio: 0.4 });
  });

  it('allows negative line spacing, which pulls stacked lines together', () => {
    const onTextChange = renderControls();

    fireEvent.change(screen.getByLabelText('Line spacing'), { target: { value: '-15' } });

    expect(onTextChange).toHaveBeenCalledWith({ line_spacing_ratio: -0.15 });
  });

  it('sends the text block height, which is what line spacing competes against', () => {
    const onTextChange = renderControls();

    fireEvent.change(screen.getByLabelText('Text block height'), { target: { value: '45' } });

    expect(onTextChange).toHaveBeenCalledWith({ max_height_ratio: 0.45 });
  });

  it('re-bases the offset when the title moves to the centre', () => {

    const onTextChange = renderControls({ gravity: 'south', text_offset_ratio: 0.143 });

    fireEvent.change(screen.getByLabelText('Position'), { target: { value: 'center' } });

    expect(onTextChange).toHaveBeenCalledWith({ gravity: 'center', text_offset_ratio: 0.5 });
  });

  it('leaves a chosen centre offset alone when the position is already centre', () => {
    const onTextChange = renderControls({ gravity: 'center', text_offset_ratio: 0.7 });

    fireEvent.change(screen.getByLabelText('Vertical position'), { target: { value: '30' } });

    expect(onTextChange).toHaveBeenCalledWith({ text_offset_ratio: 0.3 });
  });

  it('sends text width as a ratio of the poster width', () => {
    const onTextChange = renderControls();

    fireEvent.change(screen.getByLabelText('Text width'), { target: { value: '60' } });

    expect(onTextChange).toHaveBeenCalledWith({ max_width_ratio: 0.6 });
  });

  it('turns automatic line breaks off', () => {
    const onTextChange = renderControls();

    fireEvent.click(screen.getByLabelText('Auto line breaks'));

    expect(onTextChange).toHaveBeenCalledWith({ auto_wrap: false });
  });

  it('reflects the options it was given rather than its own state', () => {
    renderControls({ auto_wrap: false, line_spacing_ratio: 0.25 });

    expect(screen.getByLabelText('Auto line breaks')).not.toBeChecked();
    expect(screen.getByLabelText('Line spacing')).toHaveValue('25');
  });
});

describe('PosterStyleControls on a caps-only font', () => {
  afterEach(() => {
    capsOnly.value = false;
  });

  it('leaves All caps usable on a font that has lowercase', () => {
    renderControls();

    expect(screen.getByLabelText('All caps')).toBeEnabled();
    expect(screen.queryByText(/has no lowercase/)).not.toBeInTheDocument();
  });

  it('disables All caps and says why when the font has no lowercase', () => {
    capsOnly.value = true;

    renderControls({ font_name: 'BebasNeue-Regular.ttf' });

    expect(screen.getByLabelText('All caps')).toBeDisabled();
    expect(screen.getByText(/BebasNeue-Regular has no lowercase/)).toBeInTheDocument();
  });
});

describe('PosterStyleControls effects', () => {
  it('patches vignette, glow and grain as the 0–1 ratios the renderers read', () => {
    const onOverlayChange = renderOverlayControls({
      vignette_strength: 0, vignette_color: '#000000',
      inner_glow_strength: 0, inner_glow_color: '#ffffff',
      grain_amount: 0, grain_size: 1,
    });

    fireEvent.change(screen.getByLabelText('Vignette'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('Inner glow'), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText('Grain'), { target: { value: '10' } });

    expect(onOverlayChange).toHaveBeenCalledWith({ vignette_strength: 0.4 });
    expect(onOverlayChange).toHaveBeenCalledWith({ inner_glow_strength: 0.25 });
    expect(onOverlayChange).toHaveBeenCalledWith({ grain_amount: 0.1 });
  });

  it('holds a colour or size back until its effect is on, since it would change nothing', () => {
    renderOverlayControls({
      vignette_strength: 0, vignette_color: '#000000',
      inner_glow_strength: 0.3, inner_glow_color: '#ffffff',
      grain_amount: 0, grain_size: 1,
    });

    expect(screen.getByLabelText('Vignette color')).toBeDisabled();
    expect(screen.getByLabelText('Glow color')).toBeEnabled();
    expect(screen.getByLabelText('Grain size')).toBeDisabled();
  });
});

function renderBadgeControls(badges?: Partial<BadgeOptions>) {
  const onBadgeChange = vi.fn();
  render(
    <PosterStyleControls
      overlayOptions={{ border_enabled: true } as OverlayOptions}
      textOptions={TEXT}
      onOverlayChange={vi.fn()}
      onTextChange={vi.fn()}
      badgeOptions={badges ? { ...DEFAULT_BADGE_OPTIONS, ...badges } : undefined}
      onBadgeChange={badges ? onBadgeChange : undefined}
      fonts={['Inter.ttf']}
    />
  );
  return onBadgeChange;
}

describe('PosterStyleControls badges', () => {
  it('has no Badges group where the caller passes no badge options', () => {
    renderBadgeControls();

    expect(screen.queryByRole('group', { name: 'Badges' })).not.toBeInTheDocument();
  });

  it('shows only the switch while badges are off, and turns them on with it', () => {
    const onBadgeChange = renderBadgeControls({ enabled: false });

    expect(screen.queryByLabelText('Layout')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Show media quality badges'));

    expect(onBadgeChange).toHaveBeenCalledWith({ enabled: true });
  });

  it('patches each badge by the key the renderers read', () => {
    const onBadgeChange = renderBadgeControls({ enabled: true });

    fireEvent.click(screen.getByLabelText('Resolution'));
    fireEvent.click(screen.getByLabelText('Video format'));
    fireEvent.click(screen.getByLabelText('Audio format'));
    fireEvent.click(screen.getByLabelText('Audio channels'));
    fireEvent.click(screen.getByLabelText('Audience score'));

    expect(onBadgeChange).toHaveBeenCalledWith({ show_resolution: false });
    expect(onBadgeChange).toHaveBeenCalledWith({ show_video_codec: false });
    expect(onBadgeChange).toHaveBeenCalledWith({ show_audio_codec: true });
    expect(onBadgeChange).toHaveBeenCalledWith({ show_audio_channels: false });
    expect(onBadgeChange).toHaveBeenCalledWith({ show_score: true });
  });

  it('sends opacities and sizes as ratios, colours as hex, and the side as left or right', () => {
    const onBadgeChange = renderBadgeControls({ enabled: true });

    fireEvent.change(screen.getByLabelText('Text opacity'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Text size'), { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText('Background opacity'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('Background size'), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#ffcc00' } });
    fireEvent.change(screen.getByLabelText('Background color'), { target: { value: '#112233' } });
    fireEvent.change(screen.getByLabelText('Side'), { target: { value: 'right' } });

    expect(onBadgeChange).toHaveBeenCalledWith({ text_opacity: 0.2 });
    expect(onBadgeChange).toHaveBeenCalledWith({ text_size: 1.5 });
    expect(onBadgeChange).toHaveBeenCalledWith({ background_opacity: 0.4 });
    expect(onBadgeChange).toHaveBeenCalledWith({ background_size: 2 });
    expect(onBadgeChange).toHaveBeenCalledWith({ text_color: '#ffcc00' });
    expect(onBadgeChange).toHaveBeenCalledWith({ background_color: '#112233' });
    expect(onBadgeChange).toHaveBeenCalledWith({ corner: 'right' });
  });

  it("switches to a layout with that layout's own look", () => {
    const onBadgeChange = renderBadgeControls({ enabled: true });

    fireEvent.change(screen.getByLabelText('Layout'), { target: { value: 'ghost' } });

    expect(onBadgeChange).toHaveBeenCalledWith({ layout: 'ghost', ...LAYOUT_LOOKS.ghost });
  });

  it('holds the background back for the line under the title, which has none', () => {
    renderBadgeControls({ enabled: true, layout: 'title' });

    expect(screen.getByLabelText('Background color')).toBeDisabled();
    expect(screen.getByLabelText('Background opacity')).toBeDisabled();
    expect(screen.getByLabelText('Background size')).toBeDisabled();
    expect(screen.getByLabelText('Text color')).toBeEnabled();
  });

  it('holds the side back for a layout that spans the poster', () => {
    renderBadgeControls({ enabled: true, layout: 'band' });

    expect(screen.getByLabelText('Side')).toBeDisabled();
  });
});
