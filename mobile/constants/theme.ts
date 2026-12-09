/**
 * Centralized theme system for Nabbi mobile app.
 * Aligned with root DESIGN_SYSTEM.md / web globals.css (2026-11-24 dark).
 * Surfaces are cream / near-black; sage & forest are accents only.
 */

import {useColorScheme} from "react-native";

export const LightTheme = {
  // Brand roles — strong sage CTA + white label (never green text on CTAs)
  primary: "#3F7A58", // strong brand green — default CTA fill
  secondary: "#1F3328", // forest — strong secondary fills
  accent: "#F6C531", // yellow reserved for rare highlight / cta variant

  // Backgrounds (panel = cream)
  bg: "#FAF8F3",
  background: "#FAF8F3",
  contentBackground: "#FAF8F3",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  surfaceElevated: "#F0EDE6",
  frame: "#1F3328", // rare dark chrome (marketing / auth band)

  // Text — ink ladder (match web --nabbi-fg*)
  foreground: "#12211A",
  textPrimary: "#12211A",
  textSecondary: "#3D6050",
  textTertiary: "#5A7D6A",
  textOnDark: "#FAF8F3",
  textOnYellow: "#12211A",
  primaryForeground: "#FFFFFF", // CTA label on light
  secondaryForeground: "#FAF8F3",
  accentForeground: "#12211A",

  // Brand primitives
  brandDark: "#1F3328",
  brandMuted: "#558367",
  ctaYellow: "#F6C531",
  ctaText: "#12211A",
  accentText: "#558367",
  accentFill: "#1F3328",

  // Navigation / shell — light surface, not green slabs
  navBarBg: "#FAF8F3",
  navBarText: "#12211A",
  navBarIcon: "#12211A",
  tabBarBg: "#FAF8F3",
  tabBarActive: "#3F7A58",
  tabBarInactive: "#5A7D6A",

  // Inputs
  inputBg: "#FFFFFF",
  input: "#FFFFFF",
  inputBorder: "#CCD8CE",
  inputText: "#12211A",
  placeholderText: "#5A7D6A",

  // UI — hairline ink, soft sage wash for chips only
  border: "rgba(18,33,26,0.10)",
  divider: "rgba(18,33,26,0.06)",
  chipBg: "rgba(63,122,88,0.12)",
  muted: "rgba(18,33,26,0.06)",
  chipText: "#12211A",
  mutedForeground: "#3D6050",
  chipActiveBg: "#3F7A58",
  chipActiveText: "#FFFFFF",
  badgeBg: "#3F7A58",
  badgeText: "#FFFFFF",
  cardBg: "#FFFFFF",
  cardShadow: "rgba(18,33,26,0.08)",

  // Status
  error: "#C0392B",
  destructive: "#C0392B",
  errorBg: "rgba(192,57,43,0.08)",
  success: "#3F7A58",
  successBg: "rgba(63,122,88,0.1)",
  successForeground: "#FFFFFF",

  // Icons
  iconPrimary: "#12211A",
  iconSecondary: "#3D6050",
  iconMuted: "#5A7D6A",
  white: "#FFFFFF",
  black: "#12211A",
};

export const DarkTheme: typeof LightTheme = {
  // Brand — vivid green CTA + black label (never green text on CTAs)
  primary: "#4CAF6E",
  secondary: "#558367",
  accent: "#F6C531",

  // Near-black elevation ladder (web dark 2026-11-24)
  bg: "#121413",
  background: "#121413",
  contentBackground: "#121413",
  surface: "#191B1A",
  card: "#191B1A",
  surfaceElevated: "#212423",
  frame: "#0C0D0D",

  // Off-white text — never pure #FFF
  foreground: "#ECEEED",
  textPrimary: "#ECEEED",
  textSecondary: "#A9AEAB",
  textTertiary: "#8E9390",
  textOnDark: "#ECEEED",
  textOnYellow: "#12211A",
  primaryForeground: "#000000", // CTA label on dark
  secondaryForeground: "#FAF8F3",
  accentForeground: "#12211A",

  brandDark: "#1F3328",
  brandMuted: "#8CC4A0",
  ctaYellow: "#F6C531",
  ctaText: "#12211A",
  accentText: "#8CC4A0",
  accentFill: "#1F3328",

  // Shell chrome = frame, not forest canvas
  navBarBg: "#121413",
  navBarText: "#ECEEED",
  navBarIcon: "#ECEEED",
  tabBarBg: "#191B1A",
  tabBarActive: "#4CAF6E",
  tabBarInactive: "#8E9390",

  inputBg: "#191B1A",
  input: "#191B1A",
  inputBorder: "rgba(255,255,255,0.14)",
  inputText: "#ECEEED",
  placeholderText: "#8E9390",

  border: "rgba(255,255,255,0.08)",
  divider: "rgba(255,255,255,0.06)",
  chipBg: "rgba(140,196,160,0.14)",
  muted: "rgba(255,255,255,0.06)",
  chipText: "#ECEEED",
  mutedForeground: "#A9AEAB",
  chipActiveBg: "#4CAF6E",
  chipActiveText: "#000000",
  badgeBg: "#4CAF6E",
  badgeText: "#000000",
  cardBg: "#191B1A",
  cardShadow: "rgba(0,0,0,0.45)",

  error: "#F08080",
  destructive: "#F08080",
  errorBg: "rgba(240,128,128,0.14)",
  success: "#4CAF6E",
  successBg: "rgba(76,175,110,0.14)",
  successForeground: "#000000",

  iconPrimary: "#ECEEED",
  iconSecondary: "#A9AEAB",
  iconMuted: "#8E9390",
  white: "#FFFFFF",
  black: "#12211A",
};

export type AppTheme = typeof LightTheme;

/** Maps color scheme names to tokens — used across screens via `Colors[scheme]`. */
export const Colors = {
  light: LightTheme,
  dark: DarkTheme,
} as const;

export function useAppTheme(): AppTheme {
  const scheme = useColorScheme();
  return scheme === "dark" ? DarkTheme : LightTheme;
}
