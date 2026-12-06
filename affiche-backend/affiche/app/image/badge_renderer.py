import math
from pathlib import Path
from typing import List, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

from affiche.app.image.font_store import RESOURCES_DIR
from affiche.app.image.model.badge_options import STAR, BadgeOptions

BADGE_FONT = "Oswald-Medium.ttf"

REFERENCE_WIDTH = 400

STAR_SIZE_RATIO = 0.62
STAR_GAP_RATIO = 0.22

Box = Tuple[int, int, int, int]
RGBA = Tuple[int, int, int, int]

def _rgba(hex_color: str, opacity: float) -> RGBA:
    h = hex_color.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), round(255 * opacity)

class _Paint:

    def __init__(self, size, options: BadgeOptions):
        self.background_layer = Image.new("RGBA", size, (0, 0, 0, 0))
        self.text_layer = Image.new("RGBA", size, (0, 0, 0, 0))
        self.background = ImageDraw.Draw(self.background_layer)
        self.text = ImageDraw.Draw(self.text_layer)
        self.text_fill = _rgba(options.text_color, options.text_opacity)
        self.background_fill = _rgba(options.background_color, options.background_opacity)

    def text_tint(self, share: float) -> RGBA:
        r, g, b, a = self.text_fill
        return r, g, b, round(a * share)

class BadgeRenderer:

    def __init__(self, font_dir: Optional[Path] = None):
        self._font_path = (font_dir or RESOURCES_DIR) / BADGE_FONT
        self._font_cache: dict[int, ImageFont.FreeTypeFont] = {}

    def render(self,
               image: Image.Image,
               labels: List[str],
               options: BadgeOptions,
               title_box: Optional[Box] = None) -> Image.Image:
        if not labels:
            return image
        if image.mode != "RGBA":
            image = image.convert("RGBA")

        paint = _Paint(image.size, options)
        unit = image.width / REFERENCE_WIDTH
        text_size, background_size = options.text_size, options.background_size

        if options.layout == "band":
            self._draw_band(paint, image.size, labels, unit, text_size, background_size)
        elif options.layout == "title":
            self._draw_title_line(paint, image.size, labels, unit, text_size, title_box)
        elif options.layout == "tabs":
            self._draw_tabs(paint, image.size, labels, unit, text_size, background_size,
                            options.corner)
        elif options.layout == "ghost":
            self._draw_ghost(paint, image.size, labels, unit, text_size, background_size,
                             options.corner)
        else:
            self._draw_pills(paint, image.size, labels, unit, text_size, background_size,
                             options.corner)

        image = Image.alpha_composite(image, paint.background_layer)
        return Image.alpha_composite(image, paint.text_layer)

    def _font(self, size: float) -> ImageFont.FreeTypeFont:
        px = max(1, round(size))
        font = self._font_cache.get(px)
        if font is None:
            try:
                font = ImageFont.truetype(str(self._font_path), px)
            except OSError:
                font = ImageFont.load_default(px)
            self._font_cache[px] = font
        return font

    @staticmethod
    def _width(draw: ImageDraw.ImageDraw, label: str, font: ImageFont.FreeTypeFont) -> float:
        lead = 0.0
        if label.startswith(STAR):
            label = label[len(STAR):]
            lead = font.size * (STAR_SIZE_RATIO + STAR_GAP_RATIO)
        left, _, right, _ = draw.textbbox((0, 0), label, font=font, anchor="lt")
        return lead + right - left

    @staticmethod
    def _label(draw: ImageDraw.ImageDraw, x: float, centre_y: float, label: str,
               font: ImageFont.FreeTypeFont, fill: RGBA) -> None:
        if label.startswith(STAR):
            label = label[len(STAR):]
            radius = font.size * STAR_SIZE_RATIO / 2
            centre_x = x + radius
            points = []
            for point in range(10):
                reach = radius if point % 2 == 0 else radius * 0.45
                angle = -math.pi / 2 + point * math.pi / 5
                points.append((centre_x + reach * math.cos(angle), centre_y + reach * math.sin(angle)))
            draw.polygon(points, fill=fill)
            x += font.size * (STAR_SIZE_RATIO + STAR_GAP_RATIO)
        draw.text((x, centre_y), label, font=font, fill=fill, anchor="lm")

    def _row(self, paint: _Paint, size, labels, font, pad: float, gap: float, inset: float, corner):
        widths = [self._width(paint.text, label, font) + 2 * pad for label in labels]
        total = sum(widths) + gap * (len(labels) - 1)
        x = inset if corner == "left" else size[0] - inset - total
        return widths, total, x

    def _draw_pills(self, paint, size, labels, unit, text_size, background_size, corner) -> None:
        font = self._font(15 * unit * text_size)
        pad = 9 * unit * background_size
        height = font.size + 2 * 5.5 * unit * background_size
        top = 16 * unit
        gap = 6 * unit
        widths, _, x = self._row(paint, size, labels, font, pad, gap, 16 * unit, corner)
        outline = (255, 255, 255, round(paint.background_fill[3] * 0.4))

        for label, width in zip(labels, widths):
            paint.background.rounded_rectangle(
                (x, top, x + width, top + height), radius=min(6 * unit, height / 2),
                fill=paint.background_fill, outline=outline, width=max(1, round(unit)))
            self._label(paint.text, x + pad, top + height / 2, label, font, paint.text_fill)
            x += width + gap

    def _draw_ghost(self, paint, size, labels, unit, text_size, background_size, corner) -> None:
        font = self._font(15 * unit * text_size)
        gap = 13 * unit * text_size
        centre_y = 14 * unit + font.size / 2 + 5.5 * unit
        widths, total, x = self._row(paint, size, labels, font, 0, gap, 18 * unit, corner)

        reach_x = 8 * unit * background_size
        reach_y = font.size / 2 + 3.5 * unit * background_size
        paint.background.rounded_rectangle(
            (x - reach_x, centre_y - reach_y, x + total + reach_x, centre_y + reach_y),
            radius=min(6 * unit, reach_y), fill=paint.background_fill)

        for label, width in zip(labels, widths):
            self._label(paint.text, x, centre_y, label, font, paint.text_fill)
            x += width + gap

    def _draw_tabs(self, paint, size, labels, unit, text_size, background_size, corner) -> None:
        font = self._font(17 * unit * text_size)
        pad = 9 * unit * background_size
        height = font.size + 2 * 8.5 * unit * background_size
        gap = 4 * unit
        widths, _, x = self._row(paint, size, labels, font, pad, gap, 22 * unit, corner)

        for label, width in zip(labels, widths):
            paint.background.rounded_rectangle(
                (x, 0, x + width, height), radius=min(6 * unit, height / 2),
                fill=paint.background_fill, corners=(False, False, True, True))
            self._label(paint.text, x + pad, height / 2, label, font, paint.text_fill)
            x += width + gap

    def _draw_band(self, paint, size, labels, unit, text_size, background_size) -> None:
        font = self._font(14 * unit * text_size)
        gap = 12 * unit * text_size
        rule = max(1, round(unit))
        height = font.size + 2 * 10 * unit * background_size
        centre_y = height / 2
        tick = 6 * unit * text_size

        paint.background.rectangle((0, 0, size[0], height), fill=paint.background_fill)

        widths = [self._width(paint.text, label, font) for label in labels]
        total = sum(widths) + (2 * gap + rule) * (len(labels) - 1)
        x = (size[0] - total) / 2

        for index, (label, width) in enumerate(zip(labels, widths)):
            if index:
                paint.text.rectangle((x + gap, centre_y - tick, x + gap + rule - 1, centre_y + tick),
                                     fill=paint.text_tint(0.4))
                x += 2 * gap + rule
            self._label(paint.text, x, centre_y, label, font, paint.text_fill)
            x += width

    def _draw_title_line(self, paint, size, labels, unit, text_size,
                         title_box: Optional[Box]) -> None:
        font = self._font(14 * unit * text_size)
        separator = "·"
        gap = 9 * unit * text_size
        separator_width = self._width(paint.text, separator, font)

        widths = [self._width(paint.text, label, font) for label in labels]
        total = sum(widths) + (2 * gap + separator_width) * (len(labels) - 1)

        centre_y = (title_box[3] + 15 * unit + font.size / 2) if title_box else size[1] - 60 * unit
        centre_y = min(centre_y, size[1] - 16 * unit)

        x = (size[0] - total) / 2
        for index, (label, width) in enumerate(zip(labels, widths)):
            if index:
                self._label(paint.text, x + gap, centre_y, separator, font, paint.text_fill)
                x += 2 * gap + separator_width
            self._label(paint.text, x, centre_y, label, font, paint.text_fill)
            x += width

        margin = 24 * unit
        clearance = 10 * unit
        rule = max(1, round(unit))
        left_end = (size[0] - total) / 2 - clearance
        right_start = (size[0] + total) / 2 + clearance
        if left_end > margin:
            hairline = paint.text_tint(0.35)
            paint.text.rectangle((margin, centre_y, left_end, centre_y + rule - 1), fill=hairline)
            paint.text.rectangle((right_start, centre_y, size[0] - margin, centre_y + rule - 1),
                                 fill=hairline)
