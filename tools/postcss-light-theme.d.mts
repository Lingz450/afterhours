import type { PluginCreator } from "postcss";

declare const lightTheme: PluginCreator<void>;
export default lightTheme;
export const LIGHT_SCOPE: string;
export const CARD_ZONES: string[];
export function lightColor(
  color: string,
  use: "bg" | "text" | "line",
): string | null;
export function lightValue(
  prop: string,
  value: string,
  vars?: Map<string, string>,
): string;
export function collectVars(root: import("postcss").Root): Map<string, string>;
export function lightSelector(selector: string): string;
export function colorUse(prop: string): "bg" | "text" | "line" | null;
export const VAR_LIGHT: Record<string, { text?: string; line?: string }>;
