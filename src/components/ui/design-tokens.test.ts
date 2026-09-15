import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string, background: string) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

function colorVariable(css: string, name: string) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`Missing color variable: ${name}`);
  return match[1];
}

describe("设计令牌对比度", () => {
  it("灰绿主按钮的白色文字达到 WCAG AA 4.5:1", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(contrast("#ffffff", colorVariable(css, "green-700"))).toBeGreaterThanOrEqual(4.5);
  });
  it("普通字号的次要文字在页面底色上达到 WCAG AA 4.5:1", () => {
    const css = readFileSync("src/app/globals.css", "utf8");

    expect(
      contrast(colorVariable(css, "ink-500"), colorVariable(css, "ivory-100")),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
