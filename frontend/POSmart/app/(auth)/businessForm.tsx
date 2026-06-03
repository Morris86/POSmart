import { light as C } from "@/theme/colors";
import { useRegister } from "@/hooks/Auth/useRegisterBusiness";
import React, { useRef, useState, useMemo } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";

export default function BusinessForm() {
    const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");
  const [error, setError] = useState("");


  const streetRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const stateRef = useRef<TextInput>(null);
  const zipRef = useRef<TextInput>(null);

  const canSubmit = useMemo(() => {
    return (
      businessName.trim().length > 0 &&
      street.trim().length > 0 &&
      city.trim().length > 0 &&
      state.trim().length > 0 &&
      zip.trim().length > 0
    );
  }, [businessName, street, city, state, zip]);

  const { mutateAsync: registrationMutation } = useRegister((error) => {
    setError(error.message)
  })

  const handleSubmit = async (name: string, address: string) => {
    await registrationMutation({ name, address })
    setError("")
    router.push('/(auth)/signup')
  };

  return (
    <View style={styles.container}>
      <Text style={styles.h1}>Register business</Text>
      <Text style={styles.subtitle}>Enter your business details below.</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Business name</Text>
        <TextInput
          value={businessName}
          onChangeText={setBusinessName}
          placeholder="Urban Grill"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          autoCorrect={false}
          style={styles.input}
          returnKeyType="next"
          onSubmitEditing={() => streetRef.current?.focus()}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Street address</Text>
        <TextInput
          ref={streetRef}
          value={street}
          onChangeText={setStreet}
          placeholder="123 Main St"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          autoCorrect={false}
          style={styles.input}
          returnKeyType="next"
          onSubmitEditing={() => cityRef.current?.focus()}
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.field, styles.rowFieldGrow]}>
          <Text style={styles.label}>City</Text>
          <TextInput
            ref={cityRef}
            value={city}
            onChangeText={setCity}
            placeholder="New York"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="words"
            autoCorrect={false}
            style={styles.input}
            returnKeyType="next"
            onSubmitEditing={() => stateRef.current?.focus()}
          />
        </View>

        <View style={[styles.field, styles.rowFieldState]}>
          <Text style={styles.label}>State</Text>
          <TextInput
            ref={stateRef}
            value={state}
            onChangeText={(t) => setState(t.toUpperCase().slice(0, 2))}
            placeholder="NY"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={2}
            style={styles.input}
            returnKeyType="next"
            onSubmitEditing={() => zipRef.current?.focus()}
          />
        </View>

        <View style={[styles.field, styles.rowFieldZip]}>
          <Text style={styles.label}>ZIP code</Text>
          <TextInput
            ref={zipRef}
            value={zip}
            onChangeText={(t) => setZip(t.replace(/[^0-9]/g, "").slice(0, 5))}
            placeholder="10001"
            placeholderTextColor="#9CA3AF"
            keyboardType="number-pad"
            maxLength={5}
            style={styles.input}
            returnKeyType="done"
          />
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        disabled={!canSubmit}
        onPress={() => handleSubmit(businessName, street)}
        style={({ pressed }) => [
          styles.primaryBtn,
          !canSubmit && styles.primaryBtnDisabled,
          pressed && canSubmit && { opacity: 0.9 },
        ]}
      >
        <Text style={styles.primaryBtnText}>Register business</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 26,
  },

  h1: {
    fontSize: 34,
    fontWeight: "900",
    color: "#111827",
    marginBottom: 4,
  },

  subtitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 12,
  },

  row: {
    flexDirection: "row",
    gap: 12,
  },

  rowFieldGrow: {
    flex: 1,
  },

  rowFieldState: {
    width: 64,
  },

  rowFieldZip: {
    width: 90,
  },

  field: {
    marginTop: 10,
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

  errorText: {
    marginTop: 8,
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

  primaryBtnDisabled: {
    opacity: 0.45,
  },

  primaryBtnText: {
    color: C.brandTextButton,
    fontWeight: "900",
    fontSize: 15,
  },
});