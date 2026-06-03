import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
      }}
    >
      <Stack.Screen name="index" options={{ animation: "none", gestureEnabled: false }} />
      <Stack.Screen name="customize-theme" />
      <Stack.Screen name="table-layout" />
    </Stack>
  );
}

