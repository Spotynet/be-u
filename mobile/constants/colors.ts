/**
 * Legacy color tokens — keep in sync with constants/theme.ts
 * (DESIGN_SYSTEM.md / web globals.css). Prefer theme.ts + useThemeVariant.
 */

import {useColorScheme} from "react-native";

export const LightTheme = {
  bg: "#FAF8F3",
  surface: "#FFFFFF",
  surfaceElevated: "#F0EDE6",
  frame: "#1F3328",

  brandDark: "#1F3328",
  brandMuted: "#558367",

  ctaYellow: "#F6C531",
  ctaText: "#12211A",

  textPrimary: "#12211A",
  textSecondary: "#3D6050",
  textTertiary: "#5A7D6A",
  textOnDark: "#FAF8F3",
  textOnYellow: "#12211A",

  navBarBg: "#FAF8F3",
  navBarText: "#12211A",
  navBarIcon: "#12211A",
  tabBarBg: "#FAF8F3",
  tabBarActive: "#3F7A58",
  tabBarInactive: "#5A7D6A",

  inputBg: "#FFFFFF",
  inputBorder: "#CCD8CE",
  inputText: "#12211A",
  placeholderText: "#5A7D6A",

  border: "rgba(18,33,26,0.10)",
  divider: "rgba(18,33,26,0.06)",
  chipBg: "rgba(85,131,103,0.12)",
  chipText: "#12211A",
  chipActiveBg: "#3F7A58",
  chipActiveText: "#FFFFFF",
  badgeBg: "#3F7A58",
  badgeText: "#FFFFFF",
  cardBg: "#FFFFFF",
  cardShadow: "rgba(18,33,26,0.08)",

  error: "#C0392B",
  errorBg: "rgba(192,57,43,0.08)",
  success: "#558367",
  successBg: "rgba(85,131,103,0.1)",

  iconPrimary: "#12211A",
  iconSecondary: "#3D6050",
  iconMuted: "#5A7D6A",
};

export const DarkTheme: typeof LightTheme = {
  bg: "#121413",
  surface: "#191B1A",
  surfaceElevated: "#212423",
  frame: "#0C0D0D",

  brandDark: "#ECEEED",
  brandMuted: "#8CC4A0",

  ctaYellow: "#F6C531",
  ctaText: "#12211A",

  textPrimary: "#ECEEED",
  textSecondary: "#A9AEAB",
  textTertiary: "#8E9390",
  textOnDark: "#ECEEED",
  textOnYellow: "#12211A",

  navBarBg: "#121413",
  navBarText: "#ECEEED",
  navBarIcon: "#ECEEED",
  tabBarBg: "#191B1A",
  tabBarActive: "#4CAF6E",
  tabBarInactive: "#8E9390",

  inputBg: "#191B1A",
  inputBorder: "rgba(255,255,255,0.14)",
  inputText: "#ECEEED",
  placeholderText: "#8E9390",

  border: "rgba(255,255,255,0.08)",
  divider: "rgba(255,255,255,0.06)",
  chipBg: "rgba(140,196,160,0.14)",
  chipText: "#ECEEED",
  chipActiveBg: "#4CAF6E",
  chipActiveText: "#000000",
  badgeBg: "#4CAF6E",
  badgeText: "#000000",
  cardBg: "#191B1A",
  cardShadow: "rgba(0,0,0,0.45)",

  error: "#F08080",
  errorBg: "rgba(240,128,128,0.14)",
  success: "#8CC4A0",
  successBg: "rgba(140,196,160,0.14)",

  iconPrimary: "#ECEEED",
  iconSecondary: "#A9AEAB",
  iconMuted: "#8E9390",
};

export type AppTheme = typeof LightTheme;

export function useAppTheme(): AppTheme {
  const scheme = useColorScheme();
  return scheme === "dark" ? DarkTheme : LightTheme;
}
