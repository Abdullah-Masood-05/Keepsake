<div align="center">

<img src="src/assets/logo.png" alt="Keepsake logo" width="128" height="128">

# Keepsake for Android

**Downloads with a memory.**

Download video, audio and thumbnails from YouTube, TikTok, Instagram and Facebook, directly on your phone.

[![Release](https://img.shields.io/github/v/release/Abdullah-Masood-05/Keepsake?include_prereleases)](https://github.com/Abdullah-Masood-05/Keepsake/releases)
[![Build](https://github.com/Abdullah-Masood-05/Keepsake/actions/workflows/build.yml/badge.svg?branch=android-app)](https://github.com/Abdullah-Masood-05/Keepsake/actions/workflows/build.yml)
[![Android](https://img.shields.io/badge/Android-7.0%2B%20(arm64--v8a)-3DDC84?logo=android&logoColor=white)](#requirements)
[![License](https://img.shields.io/badge/license-PolyForm%20Noncommercial-blue)](#license)

</div>

---

> This branch is the home of the **Android app** (version 3.0.0, published as pre-releases `v3.0.0-beta.N`). The desktop app (Windows, Linux and macOS) lives on the `main` branch and has its own README.

## Contents

- [Overview](#overview)
- [Features](#features)
- [Requirements](#requirements)
- [Install](#install)
- [Using Keepsake](#using-keepsake)
- [Settings](#settings)
- [Privacy](#privacy)
- [Build from source](#build-from-source)
- [Troubleshooting](#troubleshooting)
- [Third-party components](#third-party-components)
- [Legal](#legal)
- [License](#license)

## Overview

Keepsake for Android downloads videos, audio and thumbnails from public links on YouTube, TikTok, Instagram (public videos and Reels) and Facebook (public videos and Reels). Everything runs on the phone: [yt-dlp](https://github.com/yt-dlp/yt-dlp) runs inside the app through [Chaquopy](https://chaquo.com/chaquopy/), with [QuickJS-NG](https://github.com/quickjs-ng/quickjs) to solve YouTube's challenges and a bundled minimal LGPL build of FFmpeg ([ffmpeg-android-minimal-build](https://github.com/Abdullah-Masood-05/ffmpeg-android-minimal-build)) to merge streams. There is no server and no account.

Finished downloads are kept in a searchable Library, so you can find, open and share them later.

## Features

| Area | What it does |
|---|---|
| **Home** | Paste a link (or tap **Paste**), see a preview with title, channel, duration and thumbnail, pick video, audio or thumbnail, choose a quality and download. Tappable site chips (YouTube, TikTok, Instagram, Facebook) explain which link to copy. Optional clipboard detection offers a copied link. |
| **Quality picker** | Video: Best or a specific height. For Facebook, every height the video offers up to the best quality, merged to MP4 on the phone. Audio: M4A or WAV. Thumbnail: original, PNG or JPG. Optional "Prefer H.264". |
| **Downloads** | The queue with progress, speed and ETA. Filter by All, Active, Done or Failed, cancel jobs, clear finished ones. |
| **Library** | Everything you downloaded. Search by title, channel or site; filter by kind, status and category; sort by newest, oldest or title; an Insights panel shows totals and success rate. Open a file or share it. |
| **Favorites** | Items you starred, filterable by kind. |
| **Sources** | Save channels and profiles (YouTube channels, Instagram or TikTok profiles, playlists) and download from them later. |
| **Editor** | Trim and crop videos, and crop photos, on the device (see below). |
| **Settings** | Storage access, where downloads and edited files are saved, parallel downloads (1 to 10), theme, and the versions of the bundled components. |

Other details:

- Up to 10 parallel downloads (default 3), with cancel.
- In-app notifications when a download finishes or fails, with plain-language error messages.
- Dark and light themes, or follow the system.
- The Android back button closes the open dialog or sheet first, then returns to Home; on Home, press it twice within 2 seconds to leave the app.

### Editor

The Editor makes quick edits to a photo or video on your phone. It does not add filters, text or effects.

- **Crop** freely or to a ratio (Original, 1:1, 4:5, 9:16, 16:9, 4:3, 3:4), with zoom and pan.
- **Trim** a video's start and end.
- **Mute** a video.
- **Export** photos as JPG or PNG and videos as MP4. The edit is saved as a new file; the original is never changed. By default the edit is saved next to the original (see [Settings](#settings)).
- Audio-only files cannot be edited.

Video editing uses AndroidX Media3 Transformer with the phone's hardware codecs, re-encoding to H.264/AAC MP4 with frame-accurate trim and crop.

## Requirements

| | |
|---|---|
| Android version | Android 7.0 (API 24) or newer |
| CPU | 64-bit ARM (`arm64-v8a`). The APK is arm64 only, which covers almost every phone made since 2017. It will not install on 32-bit ARM or x86 devices |
| Storage permission | Asked once, at first launch (see below) |
| Network | Internet access to reach the site you download from |

**Why the storage prompt.** Keepsake saves downloads to a public folder (`Download/Keepsake` by default) and, by default, saves edited files next to the original. On Android 13 and newer it asks for access to photos, videos and audio (`READ_MEDIA_*`); on Android 12 and older it asks for storage read access, and write access on Android 9 and older. You can decline and grant it later in **Settings > Storage access > Grant**. If you permanently denied it, the button opens the system settings.

## Install

Pre-release builds are published on the [Releases](https://github.com/Abdullah-Masood-05/Keepsake/releases) page as tags named `v3.0.0-beta.N` (latest: `v3.0.0-beta.1`).

1. Download the `*arm64-v8a*.apk` file from the newest pre-release.
2. Open it on the phone. When Android asks, allow **Install unknown apps** for your browser or file manager.
3. Open Keepsake and answer the storage prompt.

About the signature: APKs built by CI are **test-signed with a debug key**. They are fine for testing, but they are not release-signed. If you previously installed a build signed with a different key (for example one you built yourself, or an older CI build signed with another key), Android refuses the update with "App not installed". Uninstall the old build first. Uninstalling removes the app's private data, but files saved to `Download/Keepsake` or the Gallery stay.

## Using Keepsake

1. Copy a link in the other app (Share, then Copy link).
2. Open Keepsake, tap **Paste** on Home (or paste into the field). The link is fetched and previewed.
3. Choose **Video**, **Audio** or **Thumbnail**, then a quality or format.
4. Tap download. Watch progress on Home or in **Downloads**.
5. Find the finished file in **Library**. Tap it to open, or share it from there. Star it to find it in **Favorites**.
6. To edit, open the **Editor** tab, pick a photo or video, crop, trim or mute, and export.

Supported links:

| Site | What works |
|---|---|
| YouTube | Single videos, Shorts, music and live links. Every quality the video offers is merged on the phone. If the built-in yt-dlp route is not ready, Keepsake falls back to youtubei.js with a PO token, and to 360p if no token can be minted |
| TikTok | Public videos |
| Instagram | Public Reels and video posts |
| Facebook | Public videos and Reels (`facebook.com`, `fb.watch`, `fb.com`) |

Not supported: other sites, private or login-only content, and DRM-protected streams. Audio is M4A (the original stream, no conversion) or WAV; there is no MP3, FLAC or OPUS output on Android.

## Settings

Settings save automatically. **Reset** restores the defaults.

| Setting | Default | Options |
|---|---|---|
| Storage access | Asked at first launch | Grant, or open system settings if permanently denied |
| Downloads save to | Downloads (`Download/Keepsake`) | Downloads, Gallery, or a folder you choose |
| Edited files save to | Same folder as the original | Same folder, Downloads, Gallery, or a folder you choose |
| Parallel downloads | 3 | 1 to 10 |
| Prefer H.264 | Off | Best compatibility; YouTube offers H.264 up to 1080p only |
| Detect links in clipboard | Off | Offers a copied link on Home |
| Theme | System | System, Light, Dark |
| Components | n/a | Shows bundled yt-dlp, ffmpeg and runtime versions, with a **Copy diagnostics** action |

A folder chosen in the picker is remembered by Android; if saving later fails with "Can't save to...", pick the folder again.

## Privacy

- Downloads happen on the device. Keepsake talks only to the site you download from; there is no Keepsake server, no account and no telemetry.
- Android has no login support. Private, members-only and login-only videos cannot be downloaded and show a message instead.
- Every helper program (yt-dlp, QuickJS, FFmpeg) ships inside the APK; nothing is fetched from a CDN at runtime.

## Build from source

The APK is built with Tauri 2, a React 19 and TypeScript front end (engine logic in `src/engine`), and a Kotlin and Python plugin in `src-tauri/plugins/keepsake-media`.

### Docker (no local Android toolchain)

Requires Docker. The image pins everything: Ubuntu 24.04, JDK 17, Android platform `android-37.0` with build-tools 37.0.0, NDK `27.2.12479018`, Rust 1.90.0 and Bun 1.4.4.

```powershell
.\docker\android\build-android.ps1            # arm64-v8a APK
.\docker\android\build-android.ps1 -AllAbis   # universal APK and every ABI split
```

`docker/android/build.sh` is the script that runs inside the container. The APK lands in `apk-out/`.

Signing: if `keepsake-release.jks` and `keystore.password` (one line) exist in `%USERPROFILE%\.keepsake` (override with `-KeystoreDir`), they are mounted read-only and the APK is release-signed (key alias `keepsake`). Without them the APK is signed with a throwaway debug key: test only, never distribute it. Other switches: `-NoBuildImage` reuses the image, `-RegenGen` regenerates the cached Android project.

### Continuous integration

[`.github/workflows/build.yml`](.github/workflows/build.yml) runs on pushes to `main` and `android-app`, on pull requests, on `v*` tags and by hand.

| Job | What it does |
|---|---|
| `check` | Typecheck, lint, unit tests, the Android Python bridge tests, front-end build |
| `android` | `tauri android init`, Chaquopy Gradle patch, fetches `libqjs.so` and `libffmpeg.so` (SHA-256 verified against [`scripts/binaries.lock.json`](scripts/binaries.lock.json)), builds the arm64-v8a APK, test-signs it, verifies it (native libs, `extractNativeLibs`, 16 KiB alignment, yt-dlp-ejs) and uploads the `keepsake-android-apk` artifact |
| `release` | On `v*` tags only: collects the artifacts plus `libffmpeg-android-sources.tar.gz` into a **draft** GitHub Release. A tag with a suffix (for example `v3.0.0-beta.1`) is marked pre-release |

To get an APK without installing anything, push, open the **Actions** tab and download `keepsake-android-apk` from the run's artifacts. To publish a pre-release: bump the version in `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`, tag (`git tag v3.0.0-beta.2 && git push origin v3.0.0-beta.2`), then review and publish the draft.

### Manual build

Needs JDK 17, the Android SDK and NDK `27.2.12479018`, Rust 1.90.0 with target `aarch64-linux-android`, Bun 1.4.x, Python 3.12, and `JAVA_HOME`, `ANDROID_HOME` and `NDK_HOME` set.

```bash
bun install
bun run android:init                     # once; generates src-tauri/gen/android
bash scripts/android-patch-gradle.sh     # after every android:init (adds Chaquopy)
bash scripts/fetch-android-binaries.sh   # libqjs.so and libffmpeg.so (Windows: .ps1)
bun run build:android                    # arm64 APK
```

`bun run android:dev` runs on a connected device or emulator. Install a built APK with `adb install -r <file.apk>`. Release APKs must be signed before Android installs them; follow [Tauri's Android signing guide](https://v2.tauri.app/distribute/sign/android/). The CI job in `build.yml` is authoritative for the exact step order.

More background: [docs/ANDROID_SELFCONTAINED.md](docs/ANDROID_SELFCONTAINED.md) (how the on-device yt-dlp route works and how to test on a phone) and [docs/RISK_REGISTER.md](docs/RISK_REGISTER.md).

## Troubleshooting

<details>
<summary><b>"Couldn't open file"</b></summary>

The file was moved or deleted, or Keepsake has no access to its folder. Check **Settings > Storage access** and grant it if it says Not allowed, or pick the save folder again.

</details>

<details>
<summary><b>Storage access is denied</b></summary>

Go to **Settings > Storage access** and tap **Grant**. If Android no longer shows the prompt (permanently denied), the button reads **Open settings**: allow photos, videos and audio (or Storage) for Keepsake there.

</details>

<details>
<summary><b>"Can't save to ..."</b></summary>

Folder access can be lost, for example after clearing app data. Pick the folder again in Settings, or switch back to Downloads.

</details>

<details>
<summary><b>Facebook or Instagram says the video is private or needs a login</b></summary>

Keepsake cannot sign in on Android. Facebook hides most non-public videos from anonymous requests. Use a public video or Reel.

</details>

<details>
<summary><b>"Only YouTube, TikTok, Instagram and Facebook links can be downloaded" or a playlist error</b></summary>

Expected. Other sites and playlist-only links are not supported on Android.

</details>

<details>
<summary><b>"App not installed" when updating</b></summary>

The installed build was signed with a different key than the new one (CI APKs use a test key). Uninstall the old build and install again. Files in `Download/Keepsake` or the Gallery are kept.

</details>

<details>
<summary><b>Rate limits and other errors</b></summary>

- **Rate limit (HTTP 429):** the site is limiting requests. Wait a few minutes.
- **Refused (403):** the post may be private or restricted.
- **Not found (404):** the link is wrong or the video was removed.
- **Not enough space:** free storage and retry.
- **File too large:** files over 500 MB are refused.
- **Couldn't combine video and audio:** retry, or pick another quality.

If YouTube fails, open **Settings > Components > Copy diagnostics** to see whether the built-in yt-dlp route reports ready, and include the output when reporting an issue.

</details>

## Third-party components

Keepsake bundles the programs below, and they keep their own licenses. Keepsake's license covers Keepsake's own code only. The full list, license texts and source links are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); the APK also carries the license texts under `assets/licenses/`.

| Component | Version | License | Use |
|---|---|---|---|
| [yt-dlp](https://github.com/yt-dlp/yt-dlp) | 2026.10.26 | Unlicense | Extraction and downloads, as a Python package in Chaquopy |
| [yt-dlp-ejs](https://github.com/yt-dlp/ejs) | 0.8.0 | Unlicense AND MIT AND ISC | YouTube challenge solver scripts |
| [QuickJS-NG](https://github.com/quickjs-ng/quickjs) | v0.18.0 | MIT | JavaScript runtime for yt-dlp (separate program, `libqjs.so`) |
| [FFmpeg](https://ffmpeg.org) | 7.1.1, minimal build | LGPL-2.1-or-later | Merging streams and audio extraction (separate program, `libffmpeg.so`) |
| [LAME](https://lame.sourceforge.io) | 3.100 | LGPL-2.0-or-later | Inside the ffmpeg build |
| [Opus](https://opus-codec.org) | 1.5.2 | BSD-3-Clause | Inside the ffmpeg build |
| [Chaquopy](https://chaquo.com/chaquopy/) | 17.2.0 | MIT | Runs Python inside the app |
| CPython, [certifi](https://github.com/certifi/python-certifi) | 3.12, 2026.10.23 | PSF, MPL-2.0 | Bundled by Chaquopy; CA bundle |
| AndroidX Media3 | 1.8.1 | Apache-2.0 | Video editor |

**FFmpeg and the LGPL.** The bundled FFmpeg is an unmodified FFmpeg 7.1.1 configured without `--enable-gpl` or `--enable-nonfree`, built by [ffmpeg-android-minimal-build](https://github.com/Abdullah-Masood-05/ffmpeg-android-minimal-build) ([release v1.0.0](https://github.com/Abdullah-Masood-05/ffmpeg-android-minimal-build/releases/tag/v1.0.0): NDK r27c, arm64, API 24). Its complete corresponding source (FFmpeg, LAME and Opus tarballs plus the build script) is the release asset `libffmpeg-android-sources.tar.gz`, and every Keepsake GitHub release carries the same file. FFmpeg runs as a separate program and is not linked into Keepsake. You may replace it by rebuilding the APK with your own `libffmpeg.so` in `src-tauri/plugins/keepsake-media/android/src/main/jniLibs/arm64-v8a/`.

The app is also built with [Tauri](https://tauri.app), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [motion](https://motion.dev), [youtubei.js](https://github.com/LuanRT/YouTube.js) (YouTube fallback route) and [Bun](https://bun.sh).

## Legal

Keepsake is a tool. It does not host, store or distribute any media. Only download content you have the right to download, such as your own uploads, public-domain or permissively licensed content, or content the owner allows you to save. Respect each site's terms of service and the copyright law in your country. The authors are not responsible for how the software is used.

## License

Keepsake is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may use, copy, modify and share it free of charge for any noncommercial purpose. Commercial use is not permitted without a separate commercial license from the authors.

Bundled third-party components keep their own licenses (see above).

Issues and pull requests are welcome.
