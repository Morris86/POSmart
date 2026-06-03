import { ThemeColors, useTheme } from "@/theme/colors";
import { useRouter } from "expo-router";
import { useLogin } from "@/hooks/Auth/useLogin";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  ImageBackground,
  Animated,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";

const RIGHT_IMAGE = require("../../assets/images/loginPageImage.png");
const BG = require("../../assets/images/loginPageBackground.jpeg");
const LOGO = require("../../assets/images/POSmartLogo.png");

const LOGIN_LOADING_DELAY_MS = 2000;
const LOADING_ICON_SIZE = 84;
const LOADING_ICON_COLOR = "rgba(243, 244, 246, 0.82)";

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export default function LoginScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const router = useRouter();
  const { width } = useWindowDimensions();
  const qc = useQueryClient()

  const isWide = width >= 900;

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = useMemo(
    () => username.trim().length > 0 && password.trim().length > 0,
    [username, password]
  );

  const hourglassSpin = useRef(new Animated.Value(0)).current;

  const { mutateAsync: loginMutation } = useLogin((error) => {
    setError(error.message)
  })

  const handleSubmit = async () => {
    if (!canSubmit || isSubmitting) return;

    setError("");
    setIsSubmitting(true);
    const startedAt = Date.now();

    const userObj = { username, password }

    try {
      const login = await loginMutation(userObj);
      const elapsed = Date.now() - startedAt;
      const remainingDelay = Math.max(0, LOGIN_LOADING_DELAY_MS - elapsed);

      if (remainingDelay > 0) {
        await wait(remainingDelay);
      }

      if (login) {
        qc.clear()
        router.replace("/(tabs)/menu");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isSubmitting) {
      hourglassSpin.stopAnimation();
      hourglassSpin.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.timing(hourglassSpin, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      })
    );
    loop.start();

    return () => {
      loop.stop();
      hourglassSpin.setValue(0);
    };
  }, [isSubmitting, hourglassSpin]);

  const hourglassRotation = hourglassSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <ImageBackground source={BG} style={styles.background} resizeMode="cover">
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.screen}>
            <View style={[styles.cardShadow, isWide ? styles.cardWide : styles.cardNarrow]}>
              <View style={[styles.cardSurface, isWide && styles.cardSurfaceWide]}>
                <View style={styles.left}>

                  <View style={styles.brandRow}>
                    <Image source={LOGO} style={styles.logo} resizeMode="contain" />
                    <Text style={styles.brandTitle}>POSmart</Text>
                  </View>

                  <View style={styles.titleRow}>
                    <Text style={styles.h1}>Login</Text>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Username</Text>
                    <TextInput
                      editable={!isSubmitting}
                      value={username}
                      onChangeText={setUsername}
                      placeholder="Username"
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <View style={styles.labelRow}>
                      <Text style={styles.label}>Password</Text>
                      <Pressable onPress={() => {}} style={({ pressed }) => pressed && { opacity: 0.7 }}>
                        <Text style={styles.link}>Forgot?</Text>
                      </Pressable>
                    </View>
                    <TextInput
                      editable={!isSubmitting}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="••••••••"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                    />
                  </View>

                  <Pressable
                    disabled={!canSubmit || isSubmitting}
                    onPress={handleSubmit}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      (!canSubmit || isSubmitting) && styles.primaryBtnDisabled,
                      pressed && canSubmit && !isSubmitting && { opacity: 0.9 },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>Sign in</Text>
                  </Pressable>

                  <View style={styles.footerRow}>
                    <Text style={styles.footerText}>Don't have an account?</Text>
                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => router.push("/(auth)/signup")}
                      style={({ pressed }) => pressed && { opacity: 0.7 }}
                    >
                      <Text style={styles.linkStrong}>Create one</Text>
                    </Pressable>
                  </View>

                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                </View>

                {isWide && (
                  <View style={styles.right}>
                    <Image source={RIGHT_IMAGE} style={styles.rightImage} resizeMode="cover" />
                  </View>
                )}
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {isSubmitting && (
        <View style={styles.loadingOverlay}>
          <Animated.View style={{ transform: [{ rotate: hourglassRotation }] }}>
            <MaterialCommunityIcons
              name="timer-sand"
              size={LOADING_ICON_SIZE}
              color={LOADING_ICON_COLOR}
            />
          </Animated.View>
        </View>
      )}
    </ImageBackground>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    background: { flex: 1 },
    safe: { flex: 1, backgroundColor: "transparent" },
    screen: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      gap: 14,
    },
    cardShadow: {
      width: "100%",
      borderRadius: 22,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.4,
      shadowRadius: 7.5,
      elevation: 12,
    },
    cardSurface: {
      flex: 1,
      borderRadius: 22,
      overflow: "hidden",
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "#E5E7EB",
    },
    cardSurfaceWide: { flexDirection: "row" },
    cardWide: { maxWidth: 980, height: 650 },
    cardNarrow: { maxWidth: 480 },
    left: {
      flex: 1,
      padding: 26,
      justifyContent: "flex-start",
      position: "relative",
    },
    right: {
      width: "44%",
      backgroundColor: "#F3F4F6",
      alignItems: "stretch",
    },
    rightImage: { width: "100%", height: "100%" },
    brandRow: {
      flexDirection: "column",
      alignItems: "flex-start",
      gap: 8,
      marginBottom: 45,
    },
    logo: { width: 75, height: 75 },
    brandTitle: { fontSize: 16, fontWeight: "700", color: "#111827" },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 6,
    },
    h1: { fontSize: 34, fontWeight: "900", color: "#111827", marginBottom: 6 },
    field: { marginTop: 10 },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    label: { fontSize: 13, fontWeight: "800", color: "#374151", marginBottom: 6 },
    input: {
      height: 46,
      borderRadius: 14,
      paddingHorizontal: 12,
      backgroundColor: "#F9FAFB",
      borderWidth: 1,
      borderColor: "#E5E7EB",
      color: "#111827",
    },
    primaryBtn: {
      marginTop: 18,
      height: 48,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.brand,
    },
    primaryBtnDisabled: { opacity: 0.45 },
    primaryBtnText: { color: C.brandTextButton, fontWeight: "900", fontSize: 15 },
    footerRow: {
      marginTop: 14,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
    },
    footerText: { color: "#6B7280", fontWeight: "700", fontSize: 13 },
    link: { color: C.brand, fontWeight: "900", fontSize: 13 },
    linkStrong: { color: C.brand, fontWeight: "900", fontSize: 13 },
    errorText: { marginTop: 6, color: "#B91C1C", fontWeight: "800", fontSize: 12 },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(75, 85, 99, 0.45)",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 999,
    },
  });