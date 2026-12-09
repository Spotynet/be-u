import React from "react";
import {TouchableOpacity, Text, TouchableOpacityProps, StyleSheet} from "react-native";
import {useThemeVariant} from "@/contexts/ThemeVariantContext";

interface ButtonProps extends TouchableOpacityProps {
  /** primary = strong green + white (light) / black (dark); secondary; outline; cta = yellow */
  variant?: "primary" | "secondary" | "outline" | "cta";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export const Button = ({
  variant = "primary",
  size = "md",
  children,
  style,
  disabled,
  ...props
}: ButtonProps) => {
  const {colors} = useThemeVariant();

  const getButtonStyle = () => {
    const baseStyle: object[] = [styles.base];

    switch (variant) {
      case "primary":
        baseStyle.push({backgroundColor: colors.primary});
        break;
      case "secondary":
        baseStyle.push({backgroundColor: colors.secondary});
        break;
      case "outline":
        baseStyle.push({
          backgroundColor: "transparent",
          borderWidth: 1,
          borderColor: colors.primary,
        });
        break;
      case "cta":
        baseStyle.push({backgroundColor: colors.ctaYellow});
        break;
    }

    switch (size) {
      case "sm":
        baseStyle.push(styles.sm);
        break;
      case "md":
        baseStyle.push(styles.md);
        break;
      case "lg":
        baseStyle.push(styles.lg);
        break;
    }

    if (disabled) {
      baseStyle.push(styles.disabled);
    }

    return baseStyle;
  };

  const getTextStyle = () => {
    const textStyle: object[] = [styles.text];

    switch (variant) {
      case "primary":
        // Always neutral label from tokens (white light / black dark) — never green
        textStyle.push({color: colors.primaryForeground});
        break;
      case "secondary":
        textStyle.push({color: colors.secondaryForeground});
        break;
      case "outline":
        textStyle.push({color: colors.textPrimary});
        break;
      case "cta":
        textStyle.push({color: colors.ctaText});
        break;
    }

    return textStyle;
  };

  return (
    <TouchableOpacity
      style={[...getButtonStyle(), style]}
      disabled={disabled}
      activeOpacity={0.85}
      {...props}>
      <Text style={getTextStyle()}>{children}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 44,
  },
  sm: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  md: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  lg: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  text: {
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.5,
  },
});
