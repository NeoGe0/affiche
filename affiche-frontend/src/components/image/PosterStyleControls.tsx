import { useId, type ReactNode } from 'react';

import { useCapsOnlyFont } from '../../hooks/useCapsOnlyFont';

import { BADGE_LAYOUTS, layoutHasBackground, layoutPatch, layoutUsesCorner } from './badges';
import { fontBaseName } from './fontName';
import { fontChoices } from './fontChoices';
import { SliderField } from './SliderField';
import type {
  BadgeLayout,
  BadgeOptions,
  GenerationOptions,
  OverlayOptions,
  TextOptions,
} from '../../types';
import styles from './PosterStyleControls.module.css';

interface PosterStyleControlsProps {
  overlayOptions: OverlayOptions;
  textOptions: TextOptions;
  onOverlayChange: (changes: Partial<OverlayOptions>) => void;
  onTextChange: (changes: Partial<TextOptions>) => void;

  badgeOptions?: BadgeOptions;
  onBadgeChange?: (changes: Partial<BadgeOptions>) => void;

  jpegQuality?: number;
  onQualityChange?: (quality: GenerationOptions['jpeg_quality']) => void;

  fonts: string[];

  titleSlot?: ReactNode;
}

const asPercent = (ratio: number) => Math.round(ratio * 100);
const fromPercent = (value: number) => value / 100;

const GRAIN_SIZE_MIN = 0.5;
const GRAIN_SIZE_MAX = 10;

const GRADIENT_DIRECTIONS: { value: OverlayOptions['gradient_direction']; label: string }[] = [
  { value: 'bottom', label: 'Bottom' },
  { value: 'top', label: 'Top' },
  { value: 'left', label: 'Left' },
  { value: 'right', label: 'Right' },
];

const GRAVITY_LABELS: { value: TextOptions['gravity']; label: string }[] = [
  { value: 'south', label: 'Bottom' },
  { value: 'center', label: 'Center' },
  { value: 'north', label: 'Top' },
];

export function PosterStyleControls({
  overlayOptions,
  textOptions,
  jpegQuality,
  onOverlayChange,
  onTextChange,
  badgeOptions,
  onBadgeChange,
  onQualityChange,
  fonts,
  titleSlot,
}: PosterStyleControlsProps) {

  const capsOnlyFont = useCapsOnlyFont(textOptions.font_name, fonts);

  const fontSizePercent = asPercent(textOptions.max_font_ratio);
  const verticalPositionPercent = asPercent(textOptions.text_offset_ratio);
  const textBlockHeightPercent = asPercent(textOptions.max_height_ratio);
  const lineSpacingPercent = asPercent(textOptions.line_spacing_ratio);
  const textWidthPercent = asPercent(textOptions.max_width_ratio);

  const uid = useId();

  return (
    <div className={styles.controls}>
      {

}
      <details open className={`${styles.group} ${styles.foldedGroup}`}>
        <summary className={styles.groupSummary} id={`${uid}-border`}>Border</summary>

        <div role="group" aria-labelledby={`${uid}-border`}>
          <div className={styles.row}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={overlayOptions.border_enabled}
                onChange={(e) => onOverlayChange({ border_enabled: e.target.checked })}
              />
              <span>Enable border</span>
            </label>
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-border-color`}>Color</label>
            <div className={styles.colorRow}>
              <input
                id={`${uid}-border-color`}
                type="color"
                className={styles.colorInput}
                value={overlayOptions.border_color}
                disabled={!overlayOptions.border_enabled}
                onChange={(e) => onOverlayChange({ border_color: e.target.value })}
              />
              <span className={styles.colorValue}>{overlayOptions.border_color}</span>
            </div>
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-border-width`}
              label="Width"
              value={overlayOptions.border_px}
              min={0}
              max={100}
              unit="px"
              disabled={!overlayOptions.border_enabled}
              onChange={(v) => onOverlayChange({ border_px: v })}
            />
          </div>
        </div>
      </details>

      <details open className={`${styles.group} ${styles.foldedGroup}`}>
        <summary className={styles.groupSummary} id={`${uid}-gradient`}>Gradient</summary>

        <div role="group" aria-labelledby={`${uid}-gradient`}>
          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-gradient-color`}>Color</label>
            <div className={styles.colorRow}>
              <input
                id={`${uid}-gradient-color`}
                type="color"
                className={styles.colorInput}
                value={overlayOptions.gradient_color}
                onChange={(e) => onOverlayChange({ gradient_color: e.target.value })}
              />
              <span className={styles.colorValue}>{overlayOptions.gradient_color}</span>
            </div>
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-gradient-direction`}>Direction</label>
            <select
              id={`${uid}-gradient-direction`}
              className={styles.select}
              value={overlayOptions.gradient_direction}
              onChange={(e) => onOverlayChange({
                gradient_direction: e.target.value as OverlayOptions['gradient_direction'],
              })}
            >
              {GRADIENT_DIRECTIONS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {
}
          <div className={styles.row}>
            <SliderField
              id={`${uid}-solid-height`}
              label="Solid height"
              value={asPercent(overlayOptions.matte_height_ratio)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onOverlayChange({ matte_height_ratio: fromPercent(v) })}
            />
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-fade-height`}
              label="Fade height"
              value={asPercent(overlayOptions.fade_height_ratio)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onOverlayChange({ fade_height_ratio: fromPercent(v) })}
            />
          </div>
        </div>
      </details>

      <details open className={`${styles.group} ${styles.foldedGroup}`}>
        <summary className={styles.groupSummary} id={`${uid}-text`}>Text</summary>

        <div role="group" aria-labelledby={`${uid}-text`}>
          <div className={styles.row}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={textOptions.enabled}
                onChange={(e) => onTextChange({ enabled: e.target.checked })}
              />
              <span>Overlay title text</span>
            </label>
          </div>

          {titleSlot}

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-font`}>Font</label>
            {

}
            <select
              id={`${uid}-font`}
              className={styles.select}
              style={{ fontFamily: `"${fontBaseName(textOptions.font_name)}"` }}
              value={textOptions.font_name}
              onChange={(e) => onTextChange({ font_name: e.target.value })}
            >
              {fontChoices(fonts, textOptions.font_name).map((font) => (
                <option key={font} value={font} style={{ fontFamily: `"${fontBaseName(font)}"` }}>
                  {fontBaseName(font)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-font-size`}
              label="Font size"
              value={fontSizePercent}
              min={5}
              max={30}
              unit="%"
              onChange={(v) => onTextChange({ max_font_ratio: fromPercent(v) })}
            />
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-font-color`}>Color</label>
            <div className={styles.colorRow}>
              <input
                id={`${uid}-font-color`}
                type="color"
                className={styles.colorInput}
                value={textOptions.font_color}
                onChange={(e) => onTextChange({ font_color: e.target.value })}
              />
              <span className={styles.colorValue}>{textOptions.font_color}</span>
            </div>
          </div>

          {
}
          <div className={styles.row}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={textOptions.all_caps}
                disabled={capsOnlyFont}
                onChange={(e) => onTextChange({ all_caps: e.target.checked })}
              />
              <span className={capsOnlyFont ? styles.disabledText : undefined}>All caps</span>
            </label>
            {capsOnlyFont && (
              <span className={styles.hint}>
                {fontBaseName(textOptions.font_name)} has no lowercase
              </span>
            )}
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-position`}>Position</label>
            <select
              id={`${uid}-position`}
              className={styles.select}
              value={textOptions.gravity}
              onChange={(e) => {
                const gravity = e.target.value as TextOptions['gravity'];
                onTextChange(
                  gravity === 'center' && textOptions.gravity !== 'center'
                    ? { gravity, text_offset_ratio: 0.5 }
                    : { gravity }
                );
              }}
            >
              {GRAVITY_LABELS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <div className={styles.row}>
              <SliderField
                id={`${uid}-vertical-position`}
                label="Vertical position"
                value={verticalPositionPercent}
                min={0}
                max={100}
                unit="%"
                describedBy={`${uid}-vertical-position-help`}
                onChange={(v) => onTextChange({ text_offset_ratio: fromPercent(v) })}
              />
            </div>
            <p className={styles.help} id={`${uid}-vertical-position-help`}>
              {textOptions.gravity === 'center'
                ? 'Measured from the bottom — 50% is the middle of the poster.'
                : 'Distance from the poster edge — higher moves the title further in.'}
            </p>
          </div>

          {

}
          <details className={styles.fineTune}>
            <summary className={styles.fineTuneSummary}>Fine-tune the title</summary>

            <div className={styles.field}>
              <div className={styles.row}>
                <SliderField
                  id={`${uid}-line-spacing`}
                  label="Line spacing"
                  value={lineSpacingPercent}
                  min={-20}
                  max={100}
                  unit="%"
                  describedBy={`${uid}-line-spacing-help`}
                  onChange={(v) => onTextChange({ line_spacing_ratio: fromPercent(v) })}
                />
              </div>
              <p className={styles.help} id={`${uid}-line-spacing-help`}>
                Gap between the lines of a multi-line title. Negative pulls them together.
              </p>
            </div>

            <div className={styles.field}>
              <div className={styles.row}>
                <SliderField
                  id={`${uid}-text-width`}
                  label="Text width"
                  value={textWidthPercent}
                  min={10}
                  max={100}
                  unit="%"
                  describedBy={`${uid}-text-width-help`}
                  onChange={(v) => onTextChange({ max_width_ratio: fromPercent(v) })}
                />
              </div>
              <p className={styles.help} id={`${uid}-text-width-help`}>
                How much of the poster&apos;s width one line of the title may use.
              </p>
            </div>

            {

}
            <div className={styles.field}>
              <div className={styles.row}>
                <SliderField
                  id={`${uid}-text-block-height`}
                  label="Text block height"
                  value={textBlockHeightPercent}
                  min={5}
                  max={100}
                  unit="%"
                  describedBy={`${uid}-text-block-height-help`}
                  onChange={(v) => onTextChange({ max_height_ratio: fromPercent(v) })}
                />
              </div>
              <p className={styles.help} id={`${uid}-text-block-height-help`}>
                How much of the poster&apos;s height the whole title may fill. Raise it to let line
                spacing spread the lines instead of shrinking the text.
              </p>
            </div>

            <div className={styles.field}>
              <div className={styles.row}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={textOptions.auto_wrap}
                    aria-describedby={`${uid}-auto-wrap-help`}
                    onChange={(e) => onTextChange({ auto_wrap: e.target.checked })}
                  />
                  <span>Auto line breaks</span>
                </label>
              </div>
              <p className={styles.help} id={`${uid}-auto-wrap-help`}>
                Breaks a long title across lines so it can be drawn larger. Line breaks typed into a
                title are always kept, and turn this off for that title.
              </p>
            </div>

            <div className={styles.field}>
              <div className={styles.row}>
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={textOptions.break_on_symbols}
                    aria-describedby={`${uid}-break-symbols-help`}
                    onChange={(e) => onTextChange({ break_on_symbols: e.target.checked })}
                  />
                  <span>Break on “ - ”, “: ”</span>
                </label>
              </div>
              <p className={styles.help} id={`${uid}-break-symbols-help`}>
                Starts a new line where the title contains one of these separators.
              </p>
            </div>

            <div className={styles.row}>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={textOptions.stroke_enabled}
                  onChange={(e) => onTextChange({ stroke_enabled: e.target.checked })}
                />
                <span>Text outline</span>
              </label>
              {textOptions.stroke_enabled && (
                <div className={styles.colorRow}>
                  {
}
                  <input
                    type="color"
                    aria-label="Outline color"
                    className={styles.colorInput}
                    value={textOptions.stroke_color}
                    onChange={(e) => onTextChange({ stroke_color: e.target.value })}
                  />
                  <span className={styles.colorValue}>{textOptions.stroke_color}</span>
                </div>
              )}
            </div>
          </details>
        </div>
      </details>

      {

}
      <details className={`${styles.group} ${styles.foldedGroup}`}>
        <summary className={styles.groupSummary} id={`${uid}-effects`}>Effects</summary>

        <div role="group" aria-labelledby={`${uid}-effects`}>
          <div className={styles.row}>
            <SliderField
              id={`${uid}-vignette`}
              label="Vignette"
              value={asPercent(overlayOptions.vignette_strength)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onOverlayChange({ vignette_strength: fromPercent(v) })}
            />
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-vignette-color`}>Vignette color</label>
            <div className={styles.colorRow}>
              <input
                id={`${uid}-vignette-color`}
                type="color"
                className={styles.colorInput}
                value={overlayOptions.vignette_color}
                disabled={overlayOptions.vignette_strength <= 0}
                onChange={(e) => onOverlayChange({ vignette_color: e.target.value })}
              />
              <span className={styles.colorValue}>{overlayOptions.vignette_color}</span>
            </div>
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-glow`}
              label="Inner glow"
              value={asPercent(overlayOptions.inner_glow_strength)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onOverlayChange({ inner_glow_strength: fromPercent(v) })}
            />
          </div>

          <div className={styles.row}>
            <label className={styles.label} htmlFor={`${uid}-glow-color`}>Glow color</label>
            <div className={styles.colorRow}>
              <input
                id={`${uid}-glow-color`}
                type="color"
                className={styles.colorInput}
                value={overlayOptions.inner_glow_color}
                disabled={overlayOptions.inner_glow_strength <= 0}
                onChange={(e) => onOverlayChange({ inner_glow_color: e.target.value })}
              />
              <span className={styles.colorValue}>{overlayOptions.inner_glow_color}</span>
            </div>
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-grain`}
              label="Grain"
              value={asPercent(overlayOptions.grain_amount)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onOverlayChange({ grain_amount: fromPercent(v) })}
            />
          </div>

          <div className={styles.row}>
            <SliderField
              id={`${uid}-grain-size`}
              label="Grain size"
              value={overlayOptions.grain_size}
              min={GRAIN_SIZE_MIN}
              max={GRAIN_SIZE_MAX}
              step={0.5}
              unit="×"
              disabled={overlayOptions.grain_amount <= 0}
              onChange={(v) => onOverlayChange({ grain_size: v })}
            />
          </div>
        </div>
      </details>

      {badgeOptions && onBadgeChange && (
        <details open className={`${styles.group} ${styles.foldedGroup}`}>
          <summary className={styles.groupSummary} id={`${uid}-badges`}>Badges</summary>

          <div role="group" aria-labelledby={`${uid}-badges`}>
            <div className={styles.row}>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={badgeOptions.enabled}
                  onChange={(e) => onBadgeChange({ enabled: e.target.checked })}
                />
                <span>Show media quality badges</span>
              </label>
            </div>

            {badgeOptions.enabled && (
              <>
                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${uid}-badge-layout`}>Layout</label>
                  <select
                    id={`${uid}-badge-layout`}
                    className={styles.select}
                    value={badgeOptions.layout}
                    onChange={(e) =>
                      onBadgeChange(layoutPatch(e.target.value as BadgeLayout))
                    }
                  >
                    {BADGE_LAYOUTS.map(({ value, label }) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${uid}-badge-corner`}>Side</label>
                  <select
                    id={`${uid}-badge-corner`}
                    className={styles.select}
                    value={badgeOptions.corner}
                    disabled={!layoutUsesCorner(badgeOptions.layout)}
                    onChange={(e) =>
                      onBadgeChange({ corner: e.target.value as BadgeOptions['corner'] })
                    }
                  >
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                  </select>
                </div>

                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${uid}-badge-text-color`}>Text color</label>
                  <div className={styles.colorRow}>
                    <input
                      id={`${uid}-badge-text-color`}
                      type="color"
                      className={styles.colorInput}
                      value={badgeOptions.text_color}
                      onChange={(e) => onBadgeChange({ text_color: e.target.value })}
                    />
                    <span className={styles.colorValue}>{badgeOptions.text_color}</span>
                  </div>
                </div>
                <div className={styles.row}>
                  <SliderField
                    id={`${uid}-badge-text-opacity`}
                    label="Text opacity"
                    value={asPercent(badgeOptions.text_opacity)}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(v) => onBadgeChange({ text_opacity: fromPercent(v) })}
                  />
                </div>
                <div className={styles.row}>
                  <SliderField
                    id={`${uid}-badge-text-size`}
                    label="Text size"
                    value={asPercent(badgeOptions.text_size)}
                    min={50}
                    max={200}
                    step={5}
                    unit="%"
                    onChange={(v) => onBadgeChange({ text_size: fromPercent(v) })}
                  />
                </div>
                <div className={styles.row}>
                  <label className={styles.label} htmlFor={`${uid}-badge-background-color`}>Background color</label>
                  <div className={styles.colorRow}>
                    <input
                      id={`${uid}-badge-background-color`}
                      type="color"
                      className={styles.colorInput}
                      value={badgeOptions.background_color}
                      disabled={!layoutHasBackground(badgeOptions.layout)}
                      onChange={(e) => onBadgeChange({ background_color: e.target.value })}
                    />
                    <span className={styles.colorValue}>{badgeOptions.background_color}</span>
                  </div>
                </div>
                <div className={styles.row}>
                  <SliderField
                    id={`${uid}-badge-background-opacity`}
                    label="Background opacity"
                    value={asPercent(badgeOptions.background_opacity)}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    disabled={!layoutHasBackground(badgeOptions.layout)}
                    onChange={(v) => onBadgeChange({ background_opacity: fromPercent(v) })}
                  />
                </div>
                <div className={styles.row}>
                  <SliderField
                    id={`${uid}-badge-background-size`}
                    label="Background size"
                    value={asPercent(badgeOptions.background_size)}
                    min={0}
                    max={300}
                    step={10}
                    unit="%"
                    disabled={!layoutHasBackground(badgeOptions.layout)}
                    onChange={(v) => onBadgeChange({ background_size: fromPercent(v) })}
                  />
                </div>

                <div className={styles.row}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={badgeOptions.show_resolution}
                      onChange={(e) => onBadgeChange({ show_resolution: e.target.checked })}
                    />
                    <span>Resolution</span>
                  </label>
                </div>
                <div className={styles.row}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={badgeOptions.show_video_codec}
                      onChange={(e) => onBadgeChange({ show_video_codec: e.target.checked })}
                    />
                    <span>Video format</span>
                  </label>
                </div>
                <div className={styles.row}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={badgeOptions.show_audio_codec}
                      onChange={(e) => onBadgeChange({ show_audio_codec: e.target.checked })}
                    />
                    <span>Audio format</span>
                  </label>
                </div>
                <div className={styles.row}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={badgeOptions.show_audio_channels}
                      onChange={(e) => onBadgeChange({ show_audio_channels: e.target.checked })}
                    />
                    <span>Audio channels</span>
                  </label>
                </div>
                <div className={styles.row}>
                  <label className={styles.checkbox}>
                    <input
                      type="checkbox"
                      checked={badgeOptions.show_score}
                      onChange={(e) => onBadgeChange({ show_score: e.target.checked })}
                    />
                    <span>Audience score</span>
                  </label>
                </div>
              </>
            )}
          </div>
        </details>
      )}

      {jpegQuality !== undefined && onQualityChange && (
        <details className={`${styles.group} ${styles.foldedGroup}`}>
          <summary className={styles.groupSummary} id={`${uid}-output`}>Output</summary>

          <div className={styles.row} role="group" aria-labelledby={`${uid}-output`}>
            <SliderField
              id={`${uid}-quality`}
              label="Image quality"
              value={jpegQuality}
              min={50}
              max={100}
              onChange={(v) => onQualityChange(v)}
            />
          </div>
        </details>
      )}
    </div>
  );
}
