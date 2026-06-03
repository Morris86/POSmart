import { ThemeColors, useTheme } from "@/theme/colors";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSignup } from "@/hooks/Auth/useSignup";
import {
  Animated,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Restaurant, signinUser } from "@/Interfaces/intefaces";
import { useAllRest } from "@/queries/restaurants";
import { useQueryClient } from "@tanstack/react-query";

const RIGHT_IMAGE = require("../../assets/images/loginPageImage.png");
const BG = require("../../assets/images/loginPageBackground.jpeg");
const LOGO = require("../../assets/images/POSmartLogo.png");

export default function SignupScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const { Restaurants } = useAllRest()
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;
  const qc = useQueryClient()


  const [firstName, setFirstName] = useState("");
  const [userName, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loginRole, setLoginRole] = useState<"SERVER" | "OWNER">("SERVER");
  const [toggleW, setToggleW] = useState(0);
  const [isRestaurantOpen, setIsRestaurantOpen] = useState(false);
  const [restaurant, setRestaurant] = useState<Restaurant>();

  const sliderX = useRef(new Animated.Value(0)).current;

  const passwordsMatch = password.length === 4 && password === confirm;

  const { mutateAsync: signupMutation } = useSignup((error) => {
    setError(error.message);
  });

  const canSubmit = useMemo(() => {
    return (
      firstName.trim().length > 0 &&
      userName.trim().length > 0 &&
      email.trim().length > 0 &&
      password.length === 4 &&
      passwordsMatch &&
      restaurant
    );
  }, [firstName, userName, email, password, passwordsMatch, restaurant]);

  // Refs for focus chaining
  const userNameRef = useRef<TextInput>(null);
  const firstNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const handleSubmit = async () => {
    const signupObj: signinUser = {
      username: userName,
      password,
      email,
      name: firstName,
      role: loginRole,
      resId: restaurant?.id
    };

    const signup = await signupMutation(signupObj);

    if (signup){
      qc.clear()
      router.replace("/(tabs)/menu");}
  };

  useEffect(() => {
    if (!toggleW) return;

    const innerW = toggleW - 8;
    const pillW = innerW / 2;
    const toValue = loginRole === "SERVER" ? 0 : pillW;

    Animated.spring(sliderX, {
      toValue,
      useNativeDriver: true,
      damping: 18,
      stiffness: 220,
      mass: 0.9,
    }).start();
  }, [loginRole, toggleW, sliderX]);

  useEffect(() => {
    setIsRestaurantOpen(false);
    setRestaurant(undefined);
  }, [loginRole]);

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
                  {isRestaurantOpen && (
                    <Pressable
                      style={styles.dropdownBackdrop}
                      onPress={() => setIsRestaurantOpen(false)}
                    />
                  )}

                  <View style={styles.brandRow}>
                    <Image source={LOGO} style={styles.logo} resizeMode="contain" />
                    <Text style={styles.brandTitle}>POSmart</Text>
                  </View>

                  <View style={styles.titleRow}>
                    <Text style={styles.h1}>Create account</Text>

                    <View
                      style={styles.roleToggle}
                      onLayout={(e) => setToggleW(e.nativeEvent.layout.width)}
                    >
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.roleIndicator,
                          toggleW
                            ? { width: (toggleW - 8) / 2, transform: [{ translateX: sliderX }] }
                            : null,
                        ]}
                      />
                      <Pressable onPress={() => setLoginRole("SERVER")} style={styles.rolePill}>
                        <Text style={[styles.roleText, loginRole === "SERVER" && styles.roleTextActive]}>
                          SERVER
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => setLoginRole("OWNER")} style={styles.rolePill}>
                        <Text style={[styles.roleText, loginRole === "OWNER" && styles.roleTextActive]}>
                          OWNER
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={[styles.field, styles.selectField]}>
                    <View style={styles.labelRow}>
                      <Text style={styles.label}>Restaurant</Text>
                      {loginRole === 'OWNER' && (
                        <Pressable
                          onPress={() => { router.push('/(auth)/businessForm') }}
                          style={({ pressed }) => pressed && { opacity: 0.7 }}
                        >
                          <Text style={styles.link}>Don't have a business yet?</Text>
                        </Pressable>
                      )}

                    </View>
                    <Pressable
                      onPress={() => setIsRestaurantOpen((prev) => !prev)}
                      style={styles.selectInput}
                    >
                      <Text
                        style={[
                          styles.selectInputText,
                          !restaurant && styles.selectPlaceholderText,
                        ]}
                      >
                        {restaurant ? restaurant.name : "Select Restaurants"}
                      </Text>
                      <Text style={styles.selectCaret}>{isRestaurantOpen ? "▲" : "▼"}</Text>
                    </Pressable>
                    {isRestaurantOpen && (
                      <ScrollView style={styles.selectMenu}
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="handled">
                        {Restaurants && Restaurants.map((res: Restaurant) => (
                          <Pressable
                            key={res.id}
                            onPress={() => {
                              setRestaurant(res);
                              setIsRestaurantOpen(false);
                            }}
                            style={({ pressed }) => [
                              styles.selectOption,
                              pressed && styles.selectOptionPressed,
                            ]}
                          >
                            <Text style={styles.selectOptionText}>{res.name}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    )}
                  </View>

                  {/* Name row */}
                  <View style={styles.row}>
                    <View style={[styles.field, styles.rowField]}>
                      <Text style={styles.label}>First name</Text>
                      <TextInput
                        value={firstName}
                        onChangeText={setFirstName}
                        placeholder="John"
                        placeholderTextColor="#9CA3AF"
                        autoCapitalize="words"
                        autoCorrect={false}
                        style={styles.input}
                        returnKeyType="next"
                        onSubmitEditing={() => firstNameRef.current?.focus()}
                      />
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Username</Text>
                    <TextInput
                      ref={userNameRef}
                      value={userName}
                      onChangeText={setUserName}
                      placeholder="johndoe"
                      placeholderTextColor="#9CA3AF"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                      ref={emailRef}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="posmart@business.com"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                      returnKeyType="next"
                      onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                  </View>

                  <View style={styles.row}>
                    <View style={[styles.field, styles.rowField]}>
                      <Text style={styles.label}>PIN</Text>
                      <TextInput
                        ref={passwordRef}
                        value={password}
                        onChangeText={(t) => setPassword(t.replace(/[^0-9]/g, "").slice(0, 4))}
                        placeholder="••••"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry
                        keyboardType="number-pad"
                        maxLength={4}
                        style={styles.input}
                        returnKeyType="next"
                        onSubmitEditing={() => confirmRef.current?.focus()}
                      />
                    </View>

                    <View style={[styles.field, styles.rowField]}>
                      <Text style={styles.label}>Confirm PIN</Text>
                      <TextInput
                        ref={confirmRef}
                        value={confirm}
                        onChangeText={(t) => setConfirm(t.replace(/[^0-9]/g, "").slice(0, 4))}
                        placeholder="••••"
                        placeholderTextColor="#9CA3AF"
                        secureTextEntry
                        keyboardType="number-pad"
                        maxLength={4}
                        style={[
                          styles.input,
                          confirm.length === 4 && !passwordsMatch && styles.inputError,
                        ]}
                        returnKeyType="done"
                        onSubmitEditing={canSubmit ? handleSubmit : undefined}
                      />
                      {confirm.length === 4 && !passwordsMatch && (
                        <Text style={styles.errorText}>PINs don't match.</Text>
                      )}
                    </View>
                  </View>

                  <Pressable
                    disabled={!canSubmit}
                    onPress={handleSubmit}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      !canSubmit && styles.primaryBtnDisabled,
                      pressed && canSubmit && { opacity: 0.9 },
                    ]}
                  >
                    <Text style={styles.primaryBtnText}>Create account</Text>
                  </Pressable>

                  <View style={styles.footerRow}>
                    <Text style={styles.footerText}>Already have an account?</Text>
                    <Pressable
                      onPress={() => router.replace("/(auth)/login")}
                      style={({ pressed }) => pressed && { opacity: 0.7 }}
                    >
                      <Text style={styles.linkStrong}>Log in</Text>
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

  cardWide: { maxWidth: 980, height: 720 },
  cardNarrow: { maxWidth: 480 },


  dropdownBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    zIndex: 20,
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
    marginBottom: 20,
  },

  logo: { width: 75, height: 75 },

  brandTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    justifyContent: "space-between",
    marginBottom: 6,
  },

  h1: {
    fontSize: 34,
    fontWeight: "900",
    color: "#111827",
    marginBottom: 6,
  },

  roleToggle: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 999,
    padding: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    position: "relative",
    overflow: "hidden",
  },

  roleIndicator: {
    position: "absolute",
    left: 4,
    top: 4,
    bottom: 4,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  rolePill: {
    width: 70,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },

  roleText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#6B7280",
  },

  roleTextActive: {
    color: "#111827",
  },

  row: {
    flexDirection: "row",
    gap: 12,
  },

  rowField: {
    flex: 1,
  },

  field: { marginTop: 10 },

  selectField: {
  position: "relative",
  zIndex: 30,
  overflow: "visible",  // add this
},

left: {
  flex: 1,
  padding: 26,
  justifyContent: "flex-start",
  position: "relative",
  overflow: "visible",  // add this
},

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  label: {
    fontSize: 13,
    fontWeight: "800",
    color: "#374151",
    marginBottom: 6,
  },

  input: {
    height: 46,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    color: "#111827",
  },

  inputError: {
    borderColor: "#B91C1C",
  },

  selectInput: {
    height: 46,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  selectInputText: {
    color: "#111827",
    fontSize: 14,
  },

  selectPlaceholderText: {
    color: "#9CA3AF",
  },

  selectCaret: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "800",
  },

  selectMenu: {
  position: "absolute",
  top: 75,
  left: 0,
  right: 0,
  height: 200,
  borderRadius: 12,
  backgroundColor: "#FFFFFF",
  borderWidth: 1,
  borderColor: "#E5E7EB",
  zIndex: 40,
  elevation: 10,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 8,
},

  selectOption: {
    height: 42,
    paddingHorizontal: 12,
    justifyContent: "center",
  },

  selectOptionPressed: {
    backgroundColor: "#F3F4F6",
  },

  selectOptionText: {
    color: "#111827",
    fontSize: 14,
    fontWeight: "700",
  },

  errorText: {
    marginTop: 6,
    color: "#B91C1C",
    fontWeight: "800",
    fontSize: 12,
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
  primaryBtnText: {
    color: C.brandTextButton,
    fontWeight: "900",
    fontSize: 15,
  },

  footerRow: {
    marginTop: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  footerText: {
    color: "#6B7280",
    fontWeight: "700",
    fontSize: 13,
  },
  link: {
    color: C.brand,
    fontWeight: "900",
    fontSize: 13,
  },
  linkStrong: {
    color: C.brand,
    fontWeight: "900",
    fontSize: 13,
  },
  });
