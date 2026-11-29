"""Facebook on the Android yt-dlp bridge: ladder host gating, retry behaviour and error classification.

Same approach as test_keepsake_ytdlp_gating.py: keepsake_ytdlp is imported against an empty yt_dlp stub.
The allow-list itself lives in Rust (YTDLP_HOSTS) and TypeScript (ANDROID_YTDLP_HOSTS); the Python side only
decides which hosts get the retry ladder, and that list must cover every Facebook host.
"""
import importlib
import sys
import types

import pytest

import keepsake_ladder as kl

FB = "https://www.facebook.com/cnn/videos/10155529876156509/"
FB_HOSTS = ["facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com", "mbasic.facebook.com",
            "fb.watch", "fb.com", "www.fb.com", "FACEBOOK.COM.", "Fb.Watch"]
FB_URLS = [
    "https://www.facebook.com/watch?v=10155529876156509",
    "https://www.facebook.com/watch/?v=10155529876156509",
    "https://www.facebook.com/cnn/videos/10155529876156509/",
    "https://www.facebook.com/reel/1234567890",
    "https://www.facebook.com/share/v/1AbCdEf/",
    "https://www.facebook.com/share/r/1AbCdEf/",
    "https://www.facebook.com/videos/10155529876156509",
    "https://fb.watch/abcDEF123/",
]
COMMON = {
    "source_address": "0.0.0.0",
    "extractor_retries": 5,
    "retries": 15,
    "fragment_retries": 15,
    "http_chunk_size": 10485760,
}


@pytest.fixture
def ky(monkeypatch):
    monkeypatch.setitem(sys.modules, "yt_dlp", types.ModuleType("yt_dlp"))
    monkeypatch.delitem(sys.modules, "keepsake_ytdlp", raising=False)
    mod = importlib.import_module("keepsake_ytdlp")
    yield mod
    sys.modules.pop("keepsake_ytdlp", None)


@pytest.mark.parametrize("host", FB_HOSTS)
def test_site_for_facebook(host):
    assert kl.site_for(host) == "facebook"


@pytest.mark.parametrize("host", ["notfacebook.com", "facebook.com.evil.org", "fb.watch.evil.org", "evilfb.com",
                                  "instagram.com", "tiktok.com", "www.youtube.com", "", None])
def test_site_for_not_facebook(host):
    assert kl.site_for(host) != "facebook"


def test_existing_sites_unchanged():
    assert kl.site_for("www.tiktok.com") == "tiktok"
    assert kl.site_for("instagr.am") == "instagram"
    assert kl.site_for("www.youtube.com") is None


@pytest.mark.parametrize("url", FB_URLS)
def test_every_url_shape_enters_the_ladder(ky, url):
    assert ky._ladder_site(url) == "facebook"


@pytest.mark.parametrize("attempt", [0, 1])
def test_facebook_attempt_one_is_empty(attempt):
    assert kl.attempt_overrides("facebook", attempt, "1234567890123456789") == {}


def test_facebook_later_attempts_use_the_common_overrides_only():
    assert kl.attempt_overrides("facebook", 2, "1") == COMMON
    assert kl.attempt_overrides("facebook", 3, "1") == {**COMMON, "socket_timeout": 45}


def test_facebook_three_attempts_then_error(ky):
    calls = []

    def run(overrides):
        calls.append(overrides)
        raise Exception("HTTP Error 403: Forbidden")

    with pytest.raises(Exception, match="403"):
        ky._ladder(FB, None, run)
    assert calls == [{}, COMMON, {**COMMON, "socket_timeout": 45}]


@pytest.mark.parametrize("text", [
    "ERROR: [facebook] 123: You must log in to view this video",
    "ERROR: [facebook] 123: This video is only available for registered users",
    "ERROR: [facebook] 123: Video unavailable. This video may be private",
])
def test_private_facebook_video_is_login_required_and_not_retried(ky, text):
    assert ky._classify(Exception(text)) == "login_required"
    calls = []

    def run(overrides):
        calls.append(overrides)
        raise Exception(text)

    with pytest.raises(Exception):
        ky._ladder(FB, None, run)
    assert calls == [{}]


def test_facebook_gets_plain_base_options(ky):
    assert ky._opts_for(FB) == ky.BASE
    assert ky._opts_for(FB, "best") == ky.BASE
    assert ky._prepare_url(FB) == FB
