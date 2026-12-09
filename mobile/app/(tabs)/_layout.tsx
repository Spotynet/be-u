import {NativeTabs} from "expo-router/native-tabs";
import {DarkTheme, DefaultTheme, ThemeProvider} from "expo-router";
import {DynamicColorIOS, Platform} from "react-native";
import {useThemeVariant} from "@/contexts/ThemeVariantContext";
import {useNotifications} from "@/features/notifications/hooks/useNotifications";

/** Match web panel surfaces so Liquid Glass adapts correctly. */
const nabbiLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: "#3F7A58", // strong green CTA
    background: "#FAF8F3",
    card: "#FAF8F3",
    text: "#12211A",
    border: "rgba(18,33,26,0.10)",
    notification: "#C0392B",
  },
};

const nabbiDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: "#4CAF6E", // vivid green CTA
    background: "#121413",
    card: "#121413",
    text: "#ECEEED",
    border: "rgba(255,255,255,0.08)",
    notification: "#F08080",
  },
};

/** Brand green — strong light / vivid dark. */
const selectedTint =
  Platform.OS === "ios"
    ? DynamicColorIOS({light: "#3F7A58", dark: "#4CAF6E"})
    : "#3F7A58";

/** Inactive: muted ink (light) / neutral gray (dark). */
const labelColor =
  Platform.OS === "ios"
    ? DynamicColorIOS({light: "#5A7D6A", dark: "#8E9390"})
    : "#5A7D6A";
const selectedLabelColor = selectedTint;

function formatBadge(count: number): string | undefined {
  if (count <= 0) return undefined;
  if (count > 99) return "99+";
  return String(count);
}

export default function TabLayout() {
  const {colorMode, colors} = useThemeVariant();
  const {unreadCount} = useNotifications();
  const badge = formatBadge(unreadCount);

  return (
    <ThemeProvider value={colorMode === "dark" ? nabbiDarkTheme : nabbiLightTheme}>
      <NativeTabs
        tintColor={selectedTint}
        labelStyle={{
          default: {color: labelColor},
          selected: {color: selectedLabelColor},
        }}
        iconColor={{
          default: labelColor,
          selected: selectedTint,
        }}
        backgroundColor={colors.bg}
        blurEffect="systemDefault"
        minimizeBehavior="automatic"
        disableTransparentOnScrollEdge={false}
        badgeBackgroundColor={colorMode === "dark" ? "#4CAF6E" : "#3F7A58"}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{default: "house", selected: "house.fill"}}
            md={{default: "home", selected: "home"}}
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="calendario">
          <NativeTabs.Trigger.Label>Calendario</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{default: "calendar", selected: "calendar"}}
            md={{default: "calendar_month", selected: "calendar_month"}}
          />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="notificaciones">
          <NativeTabs.Trigger.Label>Avisos</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{default: "bell", selected: "bell.fill"}}
            md={{default: "notifications", selected: "notifications"}}
          />
          {badge ? (
            <NativeTabs.Trigger.Badge>{badge}</NativeTabs.Trigger.Badge>
          ) : (
            <NativeTabs.Trigger.Badge hidden />
          )}
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="perfil">
          <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{default: "person", selected: "person.fill"}}
            md={{default: "person", selected: "person"}}
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
