import { Stack } from "expo-router";
import { Asset } from "expo-asset";
import React, { useEffect, useState } from "react";

const IMAGES = [
  require("../../assets/images/loginPageBackground.jpeg"),
  require("../../assets/images/loginPageImage.png"),
  require("../../assets/images/POSmartLogo.png"),
];

export default function AuthLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;

    Asset.loadAsync(IMAGES)
      .then(() => {
        if (alive) setReady(true);
      })
      .catch(() => {
        // even if preload fails, don't block the app
        if (alive) setReady(true);
      });

    return () => {
      alive = false;
    };
  }, []);

  // prevent first-frame flicker while images decode
  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="login"
        options={{
          animation: "fade",
          animationDuration: 220,
          gestureEnabled: false,
        }}
      />

      <Stack.Screen
        name="signup"
        options={{
          presentation: "transparentModal",
          animation: "slide_from_bottom",
          animationDuration: 260,
          gestureEnabled: false,
        }}
      />
    </Stack>
  );
}
