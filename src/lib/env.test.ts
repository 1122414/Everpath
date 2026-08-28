import { describe, expect, test } from "vitest";

import { parsePublicEnv } from "./env";

describe("parsePublicEnv", () => {
  test("解析成对提供的 Supabase URL 与 anon key", () => {
    expect(
      parsePublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-anon-key",
      }),
    ).toEqual({
      supabaseUrl: "https://example.supabase.co",
      supabaseAnonKey: "public-anon-key",
    });
  });

  test("两项都缺失时返回可控的未配置状态", () => {
    expect(parsePublicEnv({})).toEqual({
      supabaseUrl: null,
      supabaseAnonKey: null,
    });
  });

  test.each([
    { NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co" },
    { NEXT_PUBLIC_SUPABASE_ANON_KEY: "public-anon-key" },
  ])("只提供一项时拒绝配置：%o", (input) => {
    expect(() => parsePublicEnv(input)).toThrow(/必须同时提供/);
  });
});
