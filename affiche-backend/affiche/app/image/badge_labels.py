from typing import Optional

from affiche.app.image.model.badge_options import BadgeValues

_VIDEO_CODECS = {
    "hevc": "HEVC", "h265": "HEVC", "x265": "HEVC",
    "h264": "H.264", "avc": "H.264", "x264": "H.264",
    "av1": "AV1",
    "vp9": "VP9",
    "vc1": "VC-1",
    "mpeg2video": "MPEG-2", "mpeg2": "MPEG-2",
    "mpeg4": "MPEG-4",
}

_AUDIO_CODECS = {
    "truehd": "TRUEHD",
    "eac3": "DD+",
    "ac3": "DD",
    "dca": "DTS", "dts": "DTS",
    "dca-ma": "DTS-HD", "dts-hd ma": "DTS-HD", "dtshd": "DTS-HD",
    "aac": "AAC",
    "flac": "FLAC",
    "opus": "OPUS",
    "mp3": "MP3",
    "pcm": "PCM",
    "vorbis": "VORBIS",
}

_CHANNEL_LAYOUTS = {1: "1.0", 2: "2.0", 3: "2.1", 6: "5.1", 7: "6.1", 8: "7.1"}

def _codec_label(codec: Optional[str], known: dict) -> Optional[str]:
    if not codec:
        return None
    key = codec.strip().lower()
    return known.get(key, key.upper()) if key else None

def badge_values(media_resolution: Optional[str],
                 video_codec: Optional[str],
                 audio_codec: Optional[str],
                 audio_channels: Optional[int],
                 audience_rating: Optional[float] = None) -> BadgeValues:
    return BadgeValues(
        resolution=media_resolution or None,
        video_codec=_codec_label(video_codec, _VIDEO_CODECS),
        audio_codec=_codec_label(audio_codec, _AUDIO_CODECS),
        audio_channels=_CHANNEL_LAYOUTS.get(audio_channels) if audio_channels else None,
        score=f"{audience_rating:.1f}" if audience_rating else None,
    )
