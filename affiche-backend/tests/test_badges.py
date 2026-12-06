from unittest.mock import MagicMock

import pytest
from PIL import Image, ImageChops

from affiche.app.image.badge_labels import badge_values
from affiche.app.image.badge_renderer import BadgeRenderer
from affiche.app.image.model.badge_options import BADGE_LAYOUTS, STAR, BadgeOptions, BadgeValues
from affiche.app.image.model.overlay_options import OverlayOptions
from affiche.app.image.model.text_options import TextOptions
from affiche.app.image.poster_decorator_service import PosterDecorationService
from affiche.config.poster_config_store import PosterConfigStore

SIZE = (400, 600)
FULL = BadgeValues(resolution="4K", video_codec="HEVC", audio_codec="TRUEHD", audio_channels="7.1")

def _poster() -> Image.Image:
    return Image.new("RGBA", SIZE, (40, 60, 90, 255))

def _changed_box(before: Image.Image, after: Image.Image):
    return ImageChops.difference(before.convert("RGB"), after.convert("RGB")).getbbox()

@pytest.mark.parametrize("plex, jellyfin, label", [
    ("hevc", "hevc", "HEVC"),
    ("h264", "h264", "H.264"),
    ("dca", "dts", "DTS"),
    ("eac3", "eac3", "DD+"),
])
def test_both_servers_spellings_fold_to_one_label(plex, jellyfin, label):
    video = plex in ("hevc", "h264")
    for spelling in (plex, jellyfin, plex.upper()):
        values = badge_values(None, spelling if video else None, None if video else spelling, None)
        assert (values.video_codec if video else values.audio_codec) == label

def test_an_unknown_codec_is_shown_as_the_server_spelled_it():
    assert badge_values(None, "prores", None, None).video_codec == "PRORES"

def test_channel_counts_become_layouts_and_an_unknown_count_says_nothing():
    assert badge_values(None, None, None, 8).audio_channels == "7.1"
    assert badge_values(None, None, None, 6).audio_channels == "5.1"
    assert badge_values(None, None, None, 13).audio_channels is None

def test_an_item_without_media_info_has_nothing_to_show():
    assert BadgeOptions(enabled=True).labels(badge_values(None, None, None, None)) == []
    assert BadgeOptions(enabled=True).labels(None) == []

def test_only_the_ticked_badges_are_kept_in_display_order():
    assert BadgeOptions().labels(FULL) == ["4K", "HEVC", "7.1"]
    everything = BadgeOptions(show_audio_codec=True)
    assert everything.labels(FULL) == ["4K", "HEVC", "TRUEHD", "7.1"]
    assert BadgeOptions(show_video_codec=False, show_audio_channels=False).labels(FULL) == ["4K"]

def test_the_audience_rating_becomes_a_one_decimal_score():
    assert badge_values(None, None, None, None, 8.36).score == "8.4"
    assert badge_values(None, None, None, None, 7).score == "7.0"

@pytest.mark.parametrize("unrated", [None, 0, 0.0])
def test_an_unrated_item_has_no_score(unrated):
    assert badge_values(None, None, None, None, unrated).score is None

def test_the_score_is_opt_in_and_comes_last_with_its_star():
    scored = FULL._replace(score="8.4")

    assert BadgeOptions().labels(scored) == ["4K", "HEVC", "7.1"]
    assert BadgeOptions(show_score=True).labels(scored) == ["4K", "HEVC", "7.1", STAR + "8.4"]
    assert BadgeOptions(show_score=True).labels(FULL) == ["4K", "HEVC", "7.1"]

def test_a_show_with_only_a_score_still_gets_that_badge():
    only_score = badge_values(None, None, None, None, 8.1)

    assert BadgeOptions(show_score=True).labels(only_score) == [STAR + "8.1"]

def test_badges_are_off_by_default():
    assert BadgeOptions().enabled is False

@pytest.mark.parametrize("bad", [
    {"layout": "stamp"}, {"corner": "middle"}, {"opacity": 1.5}, {"text_opacity": 1.5},
    {"background_opacity": -0.1}, {"text_size": 5}, {"text_color": "white"},
])
def test_invalid_options_are_refused(bad):
    with pytest.raises(ValueError):
        BadgeOptions(**bad)

def test_each_layout_starts_from_its_own_look():
    assert (BadgeOptions(layout="pills").text_color, BadgeOptions(layout="pills").background_color)         == ("#FFFFFF", "#0A0C10")
    assert (BadgeOptions(layout="tabs").text_color, BadgeOptions(layout="tabs").background_color)         == ("#10151C", "#FFFFFF")
    assert BadgeOptions(layout="ghost").text_opacity == 0.2

def test_a_chosen_look_is_kept_over_the_layouts_own():
    options = BadgeOptions(layout="tabs", text_color="#ff0000", background_opacity=0.3)

    assert options.text_color == "#FF0000"
    assert options.background_opacity == 0.3

@pytest.mark.parametrize("layout, legacy, text_opacity, background_opacity", [
    ("ghost", 0.2, 0.2, 0.4),
    ("ghost", 0.5, 0.5, 0.7),
    ("pills", 0.5, 0.5, 0.37),
])
def test_a_style_saved_with_one_opacity_keeps_its_look(layout, legacy, text_opacity, background_opacity):
    options = BadgeOptions(layout=layout, opacity=legacy)

    assert options.text_opacity == pytest.approx(text_opacity)
    assert options.background_opacity == pytest.approx(background_opacity)
    assert options.model_dump()["opacity"] is None

def test_what_is_stored_is_concrete_so_a_later_change_of_default_cannot_restyle_it():
    dumped = BadgeOptions(layout="band").model_dump()

    assert dumped["text_color"] == "#FFFFFF"
    assert dumped["background_opacity"] == 0.8
    assert BadgeOptions(**dumped) == BadgeOptions(layout="band")

@pytest.mark.parametrize("layout", BADGE_LAYOUTS)
def test_every_layout_draws_something(layout):
    poster = _poster()

    result = BadgeRenderer().render(poster, ["4K", "HEVC"], BadgeOptions(layout=layout))

    assert result.size == SIZE
    assert _changed_box(poster, result) is not None

@pytest.mark.parametrize("layout", ["pills", "ghost", "tabs"])
def test_a_score_is_drawn_with_a_star_in_front_of_the_number(layout):
    poster = _poster()
    renderer = BadgeRenderer()
    options = BadgeOptions(layout=layout)

    bare = _changed_box(poster, renderer.render(poster, ["8.4"], options))
    starred = _changed_box(poster, renderer.render(poster, [STAR + "8.4"], options))

    assert starred[2] - starred[0] > bare[2] - bare[0]

def test_no_labels_leaves_the_poster_untouched():
    poster = _poster()

    assert BadgeRenderer().render(poster, [], BadgeOptions(layout="band")) is poster

@pytest.mark.parametrize("layout", ["pills", "ghost", "tabs"])
def test_the_corner_decides_which_side_a_corner_layout_sits_on(layout):
    poster = _poster()
    renderer = BadgeRenderer()

    left = _changed_box(poster, renderer.render(poster, ["4K"], BadgeOptions(layout=layout, corner="left")))
    right = _changed_box(poster, renderer.render(poster, ["4K"], BadgeOptions(layout=layout, corner="right")))

    assert left[2] < SIZE[0] / 2
    assert right[0] > SIZE[0] / 2

def test_the_faint_text_still_shows_on_a_white_poster():
    white = Image.new("RGBA", SIZE, (255, 255, 255, 255))
    options = BadgeOptions(layout="ghost")

    result = BadgeRenderer().render(white, ["4K"], options).convert("L")

    darkest = result.getextrema()[0]
    assert darkest < 255 * (1 - options.text_opacity)

def test_the_text_colour_is_the_one_asked_for():
    black = Image.new("RGBA", SIZE, (0, 0, 0, 255))

    result = BadgeRenderer().render(
        black, ["HEVC"], BadgeOptions(layout="title", text_color="#FF0000")).convert("RGB")

    reds = [px for px in result.get_flattened_data() if px[0] > 200]
    assert reds and all(g < 40 and b < 40 for _, g, b in reds)

def test_a_larger_text_size_draws_wider_badges():
    poster = _poster()
    renderer = BadgeRenderer()

    normal = _changed_box(poster, renderer.render(poster, ["HEVC"], BadgeOptions()))
    large = _changed_box(poster, renderer.render(poster, ["HEVC"], BadgeOptions(text_size=1.6)))

    assert large[2] - large[0] > normal[2] - normal[0]

def test_a_larger_background_size_leaves_more_room_around_the_same_text():
    poster = _poster()
    renderer = BadgeRenderer()

    tight = _changed_box(poster, renderer.render(poster, ["4K"], BadgeOptions(background_size=0.5)))
    roomy = _changed_box(poster, renderer.render(poster, ["4K"], BadgeOptions(background_size=2)))

    assert roomy[3] - roomy[1] > tight[3] - tight[1]
    assert roomy[2] - roomy[0] > tight[2] - tight[0]

def test_the_line_under_the_title_follows_the_title():
    poster = _poster()
    renderer = BadgeRenderer()
    options = BadgeOptions(layout="title")

    high = _changed_box(poster, renderer.render(poster, ["4K"], options, title_box=(50, 200, 350, 260)))
    low = _changed_box(poster, renderer.render(poster, ["4K"], options, title_box=(50, 400, 350, 460)))

    assert 260 < high[1] < 400
    assert low[1] > 460

def test_a_lower_opacity_changes_the_poster_less():
    poster = _poster()
    renderer = BadgeRenderer()

    def strength(opacity: float) -> int:
        result = renderer.render(poster, ["4K"], BadgeOptions(layout="title", text_opacity=opacity))
        diff = ImageChops.difference(poster.convert("RGB"), result.convert("RGB"))
        return sum(diff.convert("L").histogram()[i] * i for i in range(256))

    assert 0 < strength(0.2) < strength(1.0)

def _decorator(badge_options=None):
    composer = MagicMock()
    composer.apply_overlay_to_image.return_value = _poster()
    text_renderer = MagicMock()
    text_renderer.render_text_boxed.return_value = (_poster(), (50, 400, 350, 460))
    badge_renderer = MagicMock()
    badge_renderer.render.side_effect = lambda image, *_: image
    service = PosterDecorationService(
        options=OverlayOptions(), text_options=TextOptions(), generator=MagicMock(),
        composer=composer, text_renderer=text_renderer,
        badge_options=badge_options, badge_renderer=badge_renderer)
    return service, badge_renderer

def test_nothing_is_drawn_while_badges_are_off():
    service, badge_renderer = _decorator()

    service.decorate_poster(b"img", "Title", badge_values=FULL)

    badge_renderer.render.assert_not_called()

def test_enabled_badges_reach_the_renderer_with_the_item_labels_and_the_title_box():
    options = BadgeOptions(enabled=True, layout="title")
    service, badge_renderer = _decorator(options)

    service.decorate_poster(b"img", "Title", badge_values=FULL)

    _, labels, used, title_box = badge_renderer.render.call_args.args
    assert labels == ["4K", "HEVC", "7.1"]
    assert used is options
    assert title_box == (50, 400, 350, 460)

def test_a_per_call_override_wins_over_the_global_badges():
    service, badge_renderer = _decorator(BadgeOptions(enabled=True))

    service.decorate_poster(b"img", "Title", badge_values=FULL,
                            badge_options=BadgeOptions(enabled=False))

    badge_renderer.render.assert_not_called()

def test_an_unstyled_poster_carries_no_badge():
    service, badge_renderer = _decorator(BadgeOptions(enabled=True))

    service.decorate_poster(b"img", "Title", badge_values=FULL, apply_style=False)

    badge_renderer.render.assert_not_called()

def test_disabled_badges_do_not_touch_the_style_fingerprint():
    service, _ = _decorator()
    before = PosterDecorationService(
        options=OverlayOptions(), text_options=TextOptions(), generator=MagicMock(),
        composer=MagicMock(), text_renderer=MagicMock()).style_fingerprint()

    assert service.style_fingerprint() == before
    assert service.style_fingerprint(badge_options=BadgeOptions(layout="band")) == before

def test_enabled_badges_are_part_of_the_style_fingerprint():
    service, _ = _decorator()
    off = service.style_fingerprint()
    pills = service.style_fingerprint(badge_options=BadgeOptions(enabled=True))
    band = service.style_fingerprint(badge_options=BadgeOptions(enabled=True, layout="band"))

    assert len({off, pills, band}) == 3

def test_the_global_badge_options_survive_a_save(tmp_path):
    store = PosterConfigStore(str(tmp_path / "poster_config.json"))
    overlay, text, generation, badges = store.get()
    assert badges.enabled is False

    saved = BadgeOptions(enabled=True, layout="ghost", text_color="#FFCC00", text_size=1.4)
    store.save(overlay, text, generation, saved)

    assert store.get()[3] == saved

def test_a_config_written_before_badges_existed_still_loads(tmp_path):
    path = tmp_path / "poster_config.json"
    store = PosterConfigStore(str(path))
    overlay, text, generation, _ = store.get()
    store.save(overlay, text, generation)
    import json
    data = json.loads(path.read_text(encoding="utf-8"))
    del data["badge_options"]
    path.write_text(json.dumps(data), encoding="utf-8")

    loaded = store.get()

    assert loaded[0] == overlay
    assert loaded[3] == BadgeOptions()
