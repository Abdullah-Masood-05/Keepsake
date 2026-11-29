// @ts-nocheck -- bun:test types are not in tsconfig; bun runs this file, tsc does not need to.
/** readClipboardText routing: Android goes through the native plugin, everything else through navigator.clipboard. */
import { afterAll, beforeEach, describe, expect, mock, test } from "bun:test";
import * as realPlatform from "../../engine/platform";
import * as realCore from "@tauri-apps/api/core";

let current = "android";
let nativeResult: unknown = { text: "https://x.test/v", blocked: false };
let nativeThrows = false;
const invokeMock = mock(async (_cmd: string) => {
  if (nativeThrows) throw new Error("denied");
  return nativeResult;
});
mock.module("../../engine/platform", () => ({ ...realPlatform, platform: () => current }));
mock.module("@tauri-apps/api/core", () => ({ ...realCore, invoke: invokeMock }));
afterAll(() => {
  mock.module("../../engine/platform", () => realPlatform);
  mock.module("@tauri-apps/api/core", () => realCore);
});

const { readClipboardText } = await import("../native");

beforeEach(() => {
  invokeMock.mockClear();
  nativeThrows = false;
  nativeResult = { text: "https://x.test/v", blocked: false };
  globalThis.navigator = { clipboard: { readText: async () => "desktop text" } } as never;
});

describe("readClipboardText", () => {
  test("android reads through the native plugin", async () => {
    current = "android";
    expect(await readClipboardText()).toEqual({ text: "https://x.test/v", blocked: false });
    expect(invokeMock.mock.calls[0][0]).toBe("plugin:keepsake-media|clipboard_read");
  });
  test("android: failed native read is blocked", async () => {
    current = "android";
    nativeThrows = true;
    expect(await readClipboardText()).toEqual({ text: "", blocked: true });
  });
  test("android: empty + blocked flag from native is blocked", async () => {
    current = "android";
    nativeResult = { text: "", blocked: true };
    expect(await readClipboardText()).toEqual({ text: "", blocked: true });
  });
  test("android: empty clipboard is not blocked", async () => {
    current = "android";
    nativeResult = { text: "", blocked: false };
    expect(await readClipboardText()).toEqual({ text: "", blocked: false });
  });
  test("desktop uses navigator.clipboard and never the plugin", async () => {
    current = "windows";
    expect(await readClipboardText()).toEqual({ text: "desktop text", blocked: false });
    expect(invokeMock).not.toHaveBeenCalled();
  });
  test("desktop: rejecting or missing clipboard is blocked", async () => {
    current = "linux";
    globalThis.navigator = { clipboard: { readText: async () => Promise.reject(new Error("no")) } } as never;
    expect(await readClipboardText()).toEqual({ text: "", blocked: true });
    globalThis.navigator = {} as never;
    expect(await readClipboardText()).toEqual({ text: "", blocked: true });
  });
});
