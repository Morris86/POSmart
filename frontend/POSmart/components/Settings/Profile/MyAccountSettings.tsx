import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useUpdateUser } from "@/hooks/Users/useUpdateUser";
import { DBUser, token } from "@/Interfaces/intefaces";

type Props = {
  currentUser: token;
};

export default function MyAccountSettings({ currentUser }: Props) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);

  const [name, setName] = useState(currentUser.name ?? "");
  const [username, setUsername] = useState(currentUser.username ?? "");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");

  const updateUser = useUpdateUser(
    () => Alert.alert("Saved", "Your account has been updated."),
    (err) => Alert.alert("Error", err.message)
  );

  const handleSaveProfile = () => {
    if (!name.trim() || !username.trim()) {
      Alert.alert("Validation", "Name and username are required.");
      return;
    }
    updateUser.mutate({ id: currentUser.id, name, username, role: currentUser.role });
  };

  const handleChangePin = () => {
    if (!/^\d{4}$/.test(newPin)) {
      Alert.alert("Invalid PIN", "PIN must be exactly 4 digits.");
      return;
    }
    if (newPin !== confirmPin) {
      Alert.alert("Mismatch", "PINs do not match.");
      return;
    }
    updateUser.mutate({ id: currentUser.id, password: newPin, role: currentUser.role });
    setNewPin("");
    setConfirmPin("");
  };

  const isLoading = updateUser.isPending;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Profile card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Profile</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={C.subtext}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Username</Text>
          <TextInput
            style={styles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="Username"
            placeholderTextColor={C.subtext}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Role</Text>
          <View style={styles.inputDisabled}>
            <Text style={styles.inputDisabledText}>{currentUser.role}</Text>
          </View>
          <Text style={styles.hint}>Role can only be changed by an owner.</Text>
        </View>

        <View style={styles.btnRow}>
          <Pressable
            style={({ pressed }) => [styles.btnPrimary, (pressed || isLoading) && styles.btnPressed]}
            onPress={handleSaveProfile}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={C.brandTextButton} />
            ) : (
              <Text style={styles.btnPrimaryText}>Save changes</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* PIN card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Change PIN</Text>

        <View style={styles.row}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>New PIN</Text>
            <TextInput
              style={styles.input}
              value={newPin}
              onChangeText={setNewPin}
              placeholder="••••"
              placeholderTextColor={C.subtext}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
          </View>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>Confirm PIN</Text>
            <TextInput
              style={styles.input}
              value={confirmPin}
              onChangeText={setConfirmPin}
              placeholder="••••"
              placeholderTextColor={C.subtext}
              keyboardType="numeric"
              maxLength={4}
              secureTextEntry
            />
          </View>
        </View>

        <Text style={styles.hint}>PINs must be exactly 4 digits.</Text>

        <View style={styles.btnRow}>
          <Pressable
            style={({ pressed }) => [styles.btnPrimary, (pressed || isLoading) && styles.btnPressed]}
            onPress={handleChangePin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={C.brandTextButton} />
            ) : (
              <Text style={styles.btnPrimaryText}>Update PIN</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Danger zone */}
      <View style={[styles.card, styles.dangerCard]}>
        <Text style={[styles.cardTitle, styles.dangerTitle]}>Danger zone</Text>
        <Text style={styles.dangerBody}>
          Permanently delete your account. This cannot be undone.
        </Text>
        <Pressable
          style={({ pressed }) => [styles.btnDanger, pressed && styles.btnPressed]}
          onPress={() =>
            Alert.alert(
              "Delete account",
              "Are you sure? This cannot be undone.",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => {} },
              ]
            )
          }
        >
          <Text style={styles.btnDangerText}>Delete my account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    container: { padding: 16, gap: 14, paddingBottom: 40 },
    card: {
      backgroundColor: C.surface,
      borderRadius: 16,
      borderWidth: 0.5,
      borderColor: C.border,
      padding: 18,
    },
    cardTitle: { fontSize: 16, fontWeight: "500", color: C.text, marginBottom: 14 },
    field: { marginBottom: 12 },
    label: { fontSize: 13, color: C.subtext, marginBottom: 6 },
    input: {
      height: 40,
      borderRadius: 10,
      borderWidth: 0.5,
      borderColor: C.border,
      paddingHorizontal: 12,
      fontSize: 14,
      color: C.text,
      backgroundColor: C.background,
    },
    inputDisabled: {
      height: 40,
      borderRadius: 10,
      borderWidth: 0.5,
      borderColor: C.border,
      paddingHorizontal: 12,
      justifyContent: "center",
      backgroundColor: C.muted,
    },
    inputDisabledText: { fontSize: 14, color: C.subtext },
    hint: { fontSize: 12, color: C.subtext, marginTop: 4 },
    row: { flexDirection: "row", gap: 12 },
    btnRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 14 },
    btnPrimary: {
      backgroundColor: C.brand,
      borderRadius: 10,
      paddingVertical: 9,
      paddingHorizontal: 20,
      alignItems: "center",
      minWidth: 120,
    },
    btnPrimaryText: { fontSize: 14, fontWeight: "500", color: C.brandTextButton },
    btnPressed: { opacity: 0.7 },
    dangerCard: { borderColor: "#CC444433" },
    dangerTitle: { color: "#CC4444" },
    dangerBody: { fontSize: 13, color: C.subtext, marginBottom: 14 },
    btnDanger: {
      borderRadius: 10,
      borderWidth: 0.5,
      borderColor: "#CC4444",
      paddingVertical: 9,
      paddingHorizontal: 16,
      alignSelf: "flex-start",
    },
    btnDangerText: { fontSize: 14, color: "#CC4444", fontWeight: "500" },
  });