// @ts-nocheck -- bun:test types are not in tsconfig ("types": ["vite/client"]); bun runs this file, tsc does not need to.
/**
 * Facebook on Android (legacy yt-dlp route). Fixtures are real yt-dlp info dicts for a public Facebook video (the
 * /videos/ URL and the /watch/?v= URL), reduced to the fields keepsake_ytdlp._reduce_format sends: progressive "sd" /
 * "hd" with no codec or height, VP9-in-MP4 DASH video-only reps (360/540/720/1080) and one AAC DASH audio rep.
 * Pure: no network, no processes. platform() and the Tauri invoke bridge are mocked.
 */
import { beforeEach, describe, expect, mock, test } from "bun:test";
import videosJson from "./fixtures/fb-videos.json";
import watchJson from "./fixtures/fb-watch.json";

let current = "android";
let invokeImpl = async () => ({});
mock.module("../platform", () => ({
  platform: () => current,
  inTauri: () => current !== "web",
  isDesktop: () => current === "windows" || current === "linux",
}));
// bun's mock.module is process-wide: export every name any app module imports from it.
mock.module("@tauri-apps/api/core", () => ({
  invoke: mock(async (...a) => invokeImpl(...a)),
  isTauri: () => true,
  Channel: class Channel {
    onmessage = () => {};
  },
  convertFileSrc: (p) => `asset://localhost/${p}`,
  addPluginListener: async () => ({ unregister: async () => {} }),
}));

const ytdlp = await import("../android-ytdlp");
const {
  ANDROID_YTDLP_HOSTS,
  isAndroidYtdlpHost,
  isAndroidYtdlpSupported,
  isFacebookHost,
  isInstagramHost,
  isMetaHost,
  ytdlpInfoToVideoInfo,
  pickYtdlpFormat,
  bestStreamsByHeight,
  hiddenStreams,
  ytdlpAlternatives,
  offerInstagramFullRoute,
  offerFacebookFullRoute,
  facebookFullHeights,
  facebookFullSelection,
  instagramBestFallback,
  instagramNeedsFullEngine,
  mapYtdlpError,
  fetchAndroidInfo,
  FACEBOOK_LOGIN_TEXT,
} = ytdlp;
const { listFormats, FACEBOOK_FULL_ENGINE_TEXT } = await import("../formats");
const { categoryOf, siteLabel } = await import("../../lib/categories");

const FB_URL = videosJson.webpage_url;
const IG_URL = "https://www.instagram.com/reel/DQabc123/";
const TT_URL = "https://www.tiktok.com/@someone/video/7300";

const videoRows = (opts) => opts.filter((o) => o.mode === "video");
const ids = (opts) => opts.map((o) => o.id);
const clone = (o) => JSON.parse(JSON.stringify(o));
const dashOnlyJson = () => {
  const j = clone(videosJson);
  j.formats = j.formats.filter((f) => f.format_id !== "sd" && f.format_id !== "hd");
  return j;
};

beforeEach(() => {
  current = "android";
  invokeImpl = async () => ({});
});

const FB_OK = [
  "https://www.facebook.com/watch?v=10155529876156509",
  "https://www.facebook.com/watch/?v=10155529876156509",
  "https://facebook.com/watch/?v=10155529876156509",
  "https://m.facebook.com/watch/?v=10155529876156509",
  "https://web.facebook.com/watch/?v=10155529876156509",
  "https://mbasic.facebook.com/watch/?v=10155529876156509",
  "https://www.facebook.com/cnn/videos/10155529876156509/",
  "https://www.facebook.com/videos/10155529876156509",
  "https://www.facebook.com/reel/1234567890",
  "https://www.facebook.com/share/v/1AbCdEf/",
  "https://www.facebook.com/share/r/1AbCdEf/",
  "https://fb.watch/abcDEF123/",
  "https://fb.com/videos/10155529876156509",
  "https://www.fb.com/watch?v=10155529876156509",
  "https://WWW.Facebook.com./watch?v=1",
];

describe("Facebook host gate", () => {
  test("the allow-list ends with the Facebook hosts", () => {
    expect([...ANDROID_YTDLP_HOSTS].slice(-3)).toEqual(["facebook.com", "fb.watch", "fb.com"]);
  });

  test("every URL shape is accepted and is a Facebook / Meta host, not Instagram", () => {
    for (const u of FB_OK) {
      expect(isAndroidYtdlpHost(u)).toBe(true);
      expect(isFacebookHost(u)).toBe(true);
      expect(isMetaHost(u)).toBe(true);
      expect(isInstagramHost(u)).toBe(false);
      expect(isAndroidYtdlpSupported(u)).toBe(true);
    }
  });

  test("lookalikes, http and other sites are rejected", () => {
    for (const u of [
      "https://notfacebook.com/watch?v=1",
      "https://facebook.com.evil.com/watch?v=1",
      "https://fb.watch.evil.com/x",
      "https://evilfb.com/x",
      "https://facebook.com@evil.com/x",
      "http://www.facebook.com/watch?v=1",
      "http://fb.watch/abc/",
      "ftp://facebook.com/x",
      "facebook.com/watch?v=1",
      "https://www.youtube.com/watch?v=x",
    ]) {
      expect(isFacebookHost(u)).toBe(false);
      expect(isAndroidYtdlpHost(u)).toBe(false);
    }
  });

  test("Instagram stays Meta, TikTok does not; not supported off Android", () => {
    expect(isMetaHost(IG_URL)).toBe(true);
    expect(isMetaHost(TT_URL)).toBe(false);
    current = "windows";
    expect(isAndroidYtdlpSupported(FB_URL)).toBe(false);
  });
});

describe("Facebook stream classification (real yt-dlp data)", () => {
  for (const [name, json] of [
    ["/videos/ URL", videosJson],
    ["/watch/?v= URL", watchJson],
  ]) {
    test(`${name}: sd / hd are video+audio, DASH reps are video-only / audio-only`, () => {
      const v = ytdlpInfoToVideoInfo(clone(json), json.webpage_url);
      expect(v.site).toBe("facebook");
      expect(v.hasVideo).toBe(true);
      const byId = Object.fromEntries(v.streams.map((s) => [s.id, s]));
      expect(byId.sd).toMatchObject({ kind: "progressive", ext: "mp4", height: 360 });
      expect(byId.hd).toMatchObject({ kind: "progressive", ext: "mp4", height: 720 });
      expect(byId.sd.vcodec).toBeUndefined();
      expect(byId.hd.acodec).toBeUndefined();
      const dash = v.streams.filter((s) => s.id.endsWith("v"));
      expect(dash.map((s) => [s.kind, s.height]).toSorted()).toEqual([
        ["video-only", 1080],
        ["video-only", 360],
        ["video-only", 540],
        ["video-only", 720],
      ]);
      const audio = v.streams.filter((s) => s.kind === "audio-only");
      expect(audio).toHaveLength(1);
      expect(audio[0]).toMatchObject({ ext: "m4a", acodec: "mp4a.40.29" });
      expect(hiddenStreams(v)).toEqual([]);
    });
  }

  test("a codec-less file that is not sd / hd keeps no height", () => {
    const j = clone(videosJson);
    j.formats.find((f) => f.format_id === "hd").format_id = "weird";
    const v = ytdlpInfoToVideoInfo(j, FB_URL);
    expect(v.streams.find((s) => s.id === "weird").height).toBeUndefined();
  });

  test("the same codec-less sd / hd on Instagram or TikTok gets no nominal height", () => {
    for (const [url, extractor] of [
      [IG_URL, "Instagram"],
      [TT_URL, "TikTok"],
    ]) {
      const v = ytdlpInfoToVideoInfo({ ...clone(videosJson), webpage_url: url, extractor }, url);
      expect(v.streams.find((s) => s.id === "hd").height).toBeUndefined();
    }
  });
});

describe("Facebook picker rows and Best", () => {
  test("Best resolves to hd (single file, no merge); 720 and 360 rows; VP9 DASH is not listed", () => {
    const v = ytdlpInfoToVideoInfo(clone(videosJson), FB_URL);
    const video = videoRows(listFormats(v));
    expect(ids(video)).toEqual(["video:best", "video:720", "video:360"]);
    expect(video[0]).toMatchObject({ label: "Best available", needsMerge: false, ext: "mp4" });
    expect(video.find((o) => o.id === "video:720")).toMatchObject({ isDefault: true, needsMerge: false });
    const pick = pickYtdlpFormat(v, "video:best");
    expect(pick).toMatchObject({ formatId: "hd", ext: "mp4", needsRemux: false, height: 720 });
    expect(pick.audioFormatId).toBeUndefined();
    expect(pick.fallback).toBeUndefined(); // the ladder (ytdlpAlternatives) carries sd
    expect(pickYtdlpFormat(v, "video:720")).toEqual(pick);
    expect(pickYtdlpFormat(v, "video:360")).toMatchObject({ formatId: "sd", ext: "mp4", height: 360 });
    // Never a VP9 DASH + AAC pair: KeepsakeMux cannot write VP9 into MP4.
    const keys = [...bestStreamsByHeight(v).values()].map((h) => h.video.id);
    expect(keys.toSorted()).toEqual(["hd", "sd"]);
  });

  test("the ladder's alternatives after hd are sd; VP9 DASH pairs are left to the full route", () => {
    const v = ytdlpInfoToVideoInfo(clone(videosJson), FB_URL);
    const primary = pickYtdlpFormat(v, "video:best");
    const alts = ytdlpAlternatives(v, "video:best", primary);
    expect(alts.clean.map((p) => p.formatId)).toEqual(["sd"]);
    expect(alts.watermarked).toEqual([]);
  });

  test("audio: M4A is the DASH AAC rep", () => {
    const v = ytdlpInfoToVideoInfo(clone(videosJson), FB_URL);
    expect(pickYtdlpFormat(v, "audio:m4a")).toMatchObject({ formatId: "1406037693452367a", ext: "m4a", needsRemux: false });
    const m4a = listFormats(v).find((o) => o.id === "audio:m4a");
    expect(m4a.disabledReason).toBeUndefined();
  });

  test("only hd listed when sd is missing; only sd when hd is missing", () => {
    for (const [drop, keep] of [
      ["sd", "hd"],
      ["hd", "sd"],
    ]) {
      const j = clone(videosJson);
      j.formats = j.formats.filter((f) => f.format_id !== drop);
      const v = ytdlpInfoToVideoInfo(j, FB_URL);
      expect(pickYtdlpFormat(v, "video:best").formatId).toBe(keep);
    }
  });
});

describe("Facebook VP9 DASH needs the full route", () => {
  test("nothing listable: specific disabled row, then one Best row once the full route is offered", () => {
    const v = ytdlpInfoToVideoInfo(dashOnlyJson(), FB_URL);
    expect(bestStreamsByHeight(v).size).toBe(0);
    expect(instagramBestFallback(v)).toBe(false);
    expect(instagramNeedsFullEngine(v)).toBe(true);
    const row = videoRows(listFormats(v));
    expect(ids(row)).toEqual(["video:none"]);
    expect(row[0].disabledReason).toBe(FACEBOOK_FULL_ENGINE_TEXT);
    expect(pickYtdlpFormat(v, "audio:m4a")).toMatchObject({ ext: "m4a" });

    offerInstagramFullRoute(v);
    expect(hiddenStreams(v).map((s) => s.height).toSorted((a, b) => a - b)).toEqual([360, 540, 720, 1080]);
    const best = videoRows(listFormats(v));
    expect(ids(best)).toEqual(["video:best"]);
    expect(best[0]).toMatchObject({ isDefault: true, needsMerge: true, ext: "mp4" });
    expect(pickYtdlpFormat(v, "video:best")).toBeNull();
  });

  test("with hd available the full route is not offered (hd is playable without the engine)", () => {
    const v = ytdlpInfoToVideoInfo(clone(videosJson), FB_URL);
    offerInstagramFullRoute(v);
    expect(hiddenStreams(v)).toEqual([]);
    expect(instagramNeedsFullEngine(v)).toBe(false);
  });

  test("the Instagram message is still used for Instagram", () => {
    const v = ytdlpInfoToVideoInfo({ ...dashOnlyJson(), webpage_url: IG_URL, extractor: "Instagram" }, IG_URL);
    expect(videoRows(listFormats(v))[0].disabledReason).toMatch(/Instagram video/);
  });
});

const A = "1406037693452367a";
const V = { 1080: "1740195457241843v", 720: "1740195453908510v", 540: "1740195463908509v", 360: "1740195447241844v" };

const ready = (json = videosJson) => {
  const v = ytdlpInfoToVideoInfo(clone(json), json.webpage_url);
  expect(offerFacebookFullRoute(v)).toBe(true);
  return v;
};

describe("Facebook full route ready: every DASH height, Best = tallest", () => {

  test("listed qualities: Best, 1080p, 720p, 540p, 360p (no nominal sd / hd rows); 1080p is the default", () => {
    for (const json of [videosJson, watchJson]) {
      const rows = videoRows(listFormats(ready(json)));
      expect(ids(rows)).toEqual(["video:best", "video:1080", "video:720", "video:540", "video:360"]);
      expect(rows.every((r) => r.needsMerge && r.ext === "mp4")).toBe(true);
      expect(rows.find((r) => r.isDefault).id).toBe("video:1080");
      expect(rows[1].label).toBe("1080p Full HD");
    }
  });

  test("Best and 720p selection strings: DASH merge, then the progressive files as fallbacks", () => {
    const v = ready();
    expect(facebookFullSelection(v, "video:best")).toEqual(["-f", `${V[1080]}+${A}/hd/sd`, "--merge-output-format", "mp4"]);
    expect(facebookFullSelection(v, "video:1080")).toEqual(facebookFullSelection(v, "video:best"));
    expect(facebookFullSelection(v, "video:720")[1]).toBe(`${V[720]}+${A}/hd/sd`);
    expect(facebookFullSelection(v, "video:540")[1]).toBe(`${V[540]}+${A}/sd/hd`);
    expect(facebookFullSelection(v, "video:360")[1]).toBe(`${V[360]}+${A}/sd/hd`);
    expect(facebookFullSelection(v, "video:2160")[1]).toBe(`${V[1080]}+${A}/hd/sd`);
    expect(facebookFullHeights(v).map((h) => h.height)).toEqual([1080, 720, 540, 360]);
  });

  test("Facebook merges to mp4 only (VP9 stays in MP4, never mkv); other sites keep mp4/mkv", async () => {
    const v = ready();
    for (const id of ["video:best", "video:720", "video:360"]) {
      const a = facebookFullSelection(v, id);
      expect(a.slice(2)).toEqual(["--merge-output-format", "mp4"]);
    }
    const { selectionArgs } = await import("../ytdlp");
    expect(selectionArgs({ formatId: "video:720", info: v }, { platform: "android" }).slice(-2)).toEqual(["--merge-output-format", "mp4/mkv"]);
  });

  test("audio, unknown heights and other hosts get no full selection", () => {
    const v = ready();
    expect(facebookFullSelection(v, "audio:m4a")).toBeNull();
    expect(facebookFullSelection(v, "video:240")).toBeNull();
    expect(pickYtdlpFormat(v, "audio:m4a")).toMatchObject({ formatId: A, ext: "m4a" });
  });

  test("DASH-only video (no sd / hd): same rows, selector without fallbacks", () => {
    const v = ytdlpInfoToVideoInfo(dashOnlyJson(), FB_URL);
    expect(offerFacebookFullRoute(v)).toBe(true);
    expect(ids(videoRows(listFormats(v)))).toEqual(["video:best", "video:1080", "video:720", "video:540", "video:360"]);
    expect(facebookFullSelection(v, "video:best")[1]).toBe(`${V[1080]}+${A}`);
  });

  test("not offered without DASH audio, without DASH video, or when hd is taller than every DASH height", () => {
    const noAudio = clone(videosJson);
    noAudio.formats = noAudio.formats.filter((f) => f.format_id !== A);
    expect(offerFacebookFullRoute(ytdlpInfoToVideoInfo(noAudio, FB_URL))).toBe(false);
    const noDash = clone(videosJson);
    noDash.formats = noDash.formats.filter((f) => !f.format_id.endsWith("v"));
    expect(offerFacebookFullRoute(ytdlpInfoToVideoInfo(noDash, FB_URL))).toBe(false);
    const low = clone(videosJson);
    low.formats = low.formats.filter((f) => f.format_id !== V[1080] && f.format_id !== V[720] && f.format_id !== V[540]);
    expect(offerFacebookFullRoute(ytdlpInfoToVideoInfo(low, FB_URL))).toBe(false);
  });

  test("Instagram and TikTok are never offered the Facebook plan", () => {
    for (const [url, extractor] of [
      [IG_URL, "Instagram"],
      [TT_URL, "TikTok"],
    ]) {
      const v = ytdlpInfoToVideoInfo({ ...clone(videosJson), webpage_url: url, extractor }, url);
      expect(offerFacebookFullRoute(v)).toBe(false);
      expect(facebookFullSelection(v, "video:best")).toBeNull();
    }
  });

  test("the legacy ladder still ends at hd then sd for the fallback", () => {
    const v = ready();
    const primary = pickYtdlpFormat(v, "video:best");
    expect(primary.formatId).toBe("hd");
    expect(ytdlpAlternatives(v, "video:best", primary).clean.map((p) => p.formatId)).toEqual(["sd"]);
  });
});

describe("Facebook full route not ready: unchanged", () => {
  test("Best = hd, 720p and 360p nominal, no plan", () => {
    const v = ytdlpInfoToVideoInfo(clone(videosJson), FB_URL);
    expect(ids(videoRows(listFormats(v)))).toEqual(["video:best", "video:720", "video:360"]);
    expect(facebookFullHeights(v)).toEqual([]);
    expect(facebookFullSelection(v, "video:best")).toBeNull();
    expect(pickYtdlpFormat(v, "video:best").formatId).toBe("hd");
  });
});

describe("Facebook errors", () => {
  test("login_required on a Facebook link names Facebook", () => {
    const e = mapYtdlpError("ytdlp:login_required: [facebook] 123: You must log in to view this video");
    expect(e).toMatchObject({ code: "login_required", message: FACEBOOK_LOGIN_TEXT, cookiesHint: false });
    expect(e.message).toMatch(/private or needs a login/);
    expect(mapYtdlpError("ytdlp:login_required: login required", FB_URL).message).toBe(FACEBOOK_LOGIN_TEXT);
  });

  test("login_required elsewhere keeps the generic text", () => {
    expect(mapYtdlpError("ytdlp:login_required: login required", IG_URL).message).not.toMatch(/Facebook/);
    expect(mapYtdlpError("ytdlp:login_required: [instagram] x: login required").message).not.toMatch(/Facebook/);
  });

  test("unsupported_url, rate_limited and the missing-plugin text mention Facebook", () => {
    expect(mapYtdlpError("ytdlp:unsupported_url: x").message).toMatch(/Facebook/);
    expect(mapYtdlpError("ytdlp:rate_limited: x").message).toMatch(/Facebook/);
    const missing = mapYtdlpError("plugin keepsake-media not found");
    expect(missing.code).toBe("ytdlp_missing");
    expect(missing.message).toMatch(/Facebook/);
  });

  test("fetchAndroidInfo maps a private Facebook video to login_required", async () => {
    invokeImpl = async () => {
      throw "ytdlp:login_required: Cannot parse data";
    };
    await expect(fetchAndroidInfo("https://fb.watch/abc/")).rejects.toMatchObject({ code: "login_required", message: FACEBOOK_LOGIN_TEXT });
  });

  test("fetchAndroidInfo returns a converted Facebook info", async () => {
    invokeImpl = async () => ({ ok: true, info: clone(watchJson) });
    const v = await fetchAndroidInfo(watchJson.webpage_url);
    expect(pickYtdlpFormat(v, "video:best").formatId).toBe("hd");
  });
});

describe("Facebook library categorisation", () => {
  test("site keys and hosts map to the Facebook category", () => {
    for (const s of ["facebook", "facebookreel", "www.facebook.com", "fb.watch", "m.facebook.com"]) {
      expect(categoryOf(s)).toBe("Facebook");
    }
    expect(siteLabel("facebook")).toBe("Facebook");
    expect(categoryOf("instagram")).toBe("Instagram");
  });
});
