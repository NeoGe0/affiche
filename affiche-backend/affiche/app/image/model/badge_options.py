from dataclasses import dataclass, asdict
from typing import List, Literal, NamedTuple, Optional
import json

from affiche.app.image.model.overlay_options import validate_hex_color, validate_range

BADGE_LAYOUTS = ("pills", "ghost", "band", "title", "tabs")
BADGE_CORNERS = ("left", "right")

class BadgeValues(NamedTuple):
    resolution: Optional[str] = None
    video_codec: Optional[str] = None
    audio_codec: Optional[str] = None
    audio_channels: Optional[str] = None
    score: Optional[str] = None

class LayoutLook(NamedTuple):
    text_color: str
    text_opacity: float
    background_color: str
    background_opacity: float

LAYOUT_LOOKS = {
    "pills": LayoutLook("#FFFFFF", 1.0, "#0A0C10", 0.74),
    "ghost": LayoutLook("#FFFFFF", 0.2, "#000000", 0.4),
    "band": LayoutLook("#FFFFFF", 1.0, "#080A0E", 0.8),
    "title": LayoutLook("#E4E7EC", 1.0, "#000000", 0.0),
    "tabs": LayoutLook("#10151C", 1.0, "#FFFFFF", 1.0),
}

STAR = "★"

@dataclass
class BadgeOptions:
    enabled: bool = False

    layout: Literal["pills", "ghost", "band", "title", "tabs"] = "pills"
    corner: Literal["left", "right"] = "left"

    text_color: Optional[str] = None
    text_opacity: Optional[float] = None
    text_size: float = 1.0
    background_color: Optional[str] = None
    background_opacity: Optional[float] = None
    background_size: float = 1.0

    show_resolution: bool = True
    show_video_codec: bool = True
    show_audio_codec: bool = False
    show_audio_channels: bool = True
    show_score: bool = False

    opacity: Optional[float] = None

    def __post_init__(self):
        if self.layout not in BADGE_LAYOUTS:
            raise ValueError(f"layout must be one of {', '.join(BADGE_LAYOUTS)}, got {self.layout}")
        if self.corner not in BADGE_CORNERS:
            raise ValueError(f"corner must be left or right, got {self.corner}")

        look = LAYOUT_LOOKS[self.layout]
        legacy = self.opacity
        self.opacity = None
        if legacy is not None:
            validate_range(legacy, 0.0, 1.0, "opacity")
            if self.text_opacity is None:
                self.text_opacity = look.text_opacity * legacy if self.layout != "ghost" else legacy
            if self.background_opacity is None:
                self.background_opacity = (min(0.7, legacy * 2) if self.layout == "ghost"
                                           else look.background_opacity * legacy)

        self.text_color = validate_hex_color(self.text_color or look.text_color)
        self.background_color = validate_hex_color(self.background_color or look.background_color)
        if self.text_opacity is None:
            self.text_opacity = look.text_opacity
        if self.background_opacity is None:
            self.background_opacity = look.background_opacity

        validate_range(self.text_opacity, 0.0, 1.0, "text_opacity")
        validate_range(self.background_opacity, 0.0, 1.0, "background_opacity")
        validate_range(self.text_size, 0.5, 2.0, "text_size")
        validate_range(self.background_size, 0.0, 3.0, "background_size")

    def labels(self, values: Optional[BadgeValues]) -> List[str]:
        if not values:
            return []
        candidates = [
            (self.show_resolution, values.resolution),
            (self.show_video_codec, values.video_codec),
            (self.show_audio_codec, values.audio_codec),
            (self.show_audio_channels, values.audio_channels),
            (self.show_score, STAR + values.score if values.score else None),
        ]
        return [label for shown, label in candidates if shown and label]

    def model_dump(self) -> dict:
        return asdict(self)

    def model_dump_json(self) -> str:
        return json.dumps(asdict(self))

    @classmethod
    def model_validate_json(cls, json_str: str) -> 'BadgeOptions':
        return cls(**json.loads(json_str))
