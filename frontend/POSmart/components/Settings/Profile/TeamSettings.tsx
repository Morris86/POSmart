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
import { Feather } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useUpdateUser } from "@/hooks/Users/useUpdateUser";
import { useAllUsers } from "@/hooks/Users/useAllUsers";
import { DBUser } from "@/Interfaces/intefaces";

type EditState = {
  name: string;
  username: string;
  role: "OWNER" | "SERVER";
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export default function TeamSettings() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);

  const { Users, isLoading: loadingUsers } = useAllUsers();
  console.log(Users)
  const updateUser = useUpdateUser();

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [editStates, setEditStates] = useState<Record<number, EditState>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const getEditState = (user: DBUser): EditState =>
    editStates[user.id] ?? { name: user.name, username: user.username, role: user.role };

  const setEditField = (id: number, field: keyof EditState, value: string) => {
    setEditStates((prev) => ({
      ...prev,
      [id]: { ...getEditState({ id } as DBUser), ...prev[id], [field]: value },
    }));
  };

  const handleToggle = (user: DBUser) => {
    if (expandedId === user.id) {
      setExpandedId(null);
    } else {
      setEditStates((prev) => ({
        ...prev,
        [user.id]: { name: user.name, username: user.username, role: user.role },
      }));
      setExpandedId(user.id);
    }
  };

  const handleSave = async (user: DBUser) => {
    const state = getEditState(user);
    if (!state.name.trim() || !state.username.trim()) {
      Alert.alert("Validation", "Name and username are required.");
      return;
    }
    setSavingId(user.id);
    try {
      await updateUser.mutateAsync({ id: user.id, name: state.name, username: state.username, role: state.role });
      setExpandedId(null);
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Could not update user.");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = (user: DBUser) => {
    Alert.alert(
      `Delete ${user.name}?`,
      "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            // wire to your delete mutation here
          },
        },
      ]
    );
  };

  if (loadingUsers) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={C.brand} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Team members</Text>

        {Users.map((user: DBUser, index: number) => {
          const isExpanded = expandedId === user.id;
          const isSaving = savingId === user.id;
          const state = getEditState(user);
          const isOwner = user.role === "OWNER";
          const isLast = index === Users.length - 1;

          return (
            <View key={user.id}>
              <View style={[styles.userRow, isLast && { borderBottomWidth: 0 }]}>
                <View style={[styles.avatar, isOwner ? styles.avatarOwner : styles.avatarServer]}>
                  <Text style={[styles.avatarText, isOwner ? styles.avatarTextOwner : styles.avatarTextServer]}>
                    {getInitials(user.name)}
                  </Text>
                </View>

                <View style={styles.userInfo}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={styles.userName}>{user.name}</Text>
                    <View style={[styles.badge, isOwner ? styles.badgeOwner : styles.badgeServer]}>
                      <Text style={[styles.badgeText, isOwner ? styles.badgeTextOwner : styles.badgeTextServer]}>
                        {user.role}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.userMeta}>{user.username}</Text>
                </View>

                <View style={styles.actions}>
                  <Pressable
                    style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
                    onPress={() => handleToggle(user)}
                  >
                    <Feather name={isExpanded ? "x" : "edit-2"} size={15} color={C.text} />
                  </Pressable>
                  {!isOwner && (
                    <Pressable
                      style={({ pressed }) => [styles.iconBtnDanger, pressed && styles.btnPressed]}
                      onPress={() => handleDelete(user)}
                    >
                      <Feather name="trash-2" size={15} color="#CC4444" />
                    </Pressable>
                  )}
                </View>
              </View>

              {isExpanded && (
                <View style={styles.editForm}>
                  <View style={styles.row}>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Name</Text>
                      <TextInput
                        style={styles.input}
                        value={state.name}
                        onChangeText={(v) => setEditField(user.id, "name", v)}
                        placeholderTextColor={C.subtext}
                      />
                    </View>
                    <View style={[styles.field, { flex: 1 }]}>
                      <Text style={styles.label}>Username</Text>
                      <TextInput
                        style={styles.input}
                        value={state.username}
                        onChangeText={(v) => setEditField(user.id, "username", v)}
                        placeholderTextColor={C.subtext}
                        autoCapitalize="none"
                      />
                    </View>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Role</Text>
                    <View style={styles.roleRow}>
                      {(["OWNER", "SERVER"] as const).map((r) => (
                        <Pressable
                          key={r}
                          style={[styles.rolePill, state.role === r && styles.rolePillActive]}
                          onPress={() => setEditField(user.id, "role", r)}
                        >
                          <Text style={[styles.rolePillText, state.role === r && styles.rolePillTextActive]}>
                            {r}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={styles.editBtnRow}>
                    <Pressable
                      style={({ pressed }) => [styles.btnSecondary, pressed && styles.btnPressed]}
                      onPress={() => setExpandedId(null)}
                    >
                      <Text style={styles.btnSecondaryText}>Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.btnPrimary, (pressed || isSaving) && styles.btnPressed]}
                      onPress={() => handleSave(user)}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator size="small" color={C.brandTextButton} />
                      ) : (
                        <Text style={styles.btnPrimaryText}>Save</Text>
                      )}
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    container: { padding: 16, paddingBottom: 40 },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    card: {
      backgroundColor: C.surface,
      borderRadius: 16,
      borderWidth: 0.5,
      borderColor: C.border,
      padding: 18,
    },
    cardTitle: { fontSize: 16, fontWeight: "500", color: C.text, marginBottom: 14 },
    userRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: C.border,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    avatarOwner: { backgroundColor: "#FFF3CD" },
    avatarServer: { backgroundColor: "#E8F5E9" },
    avatarText: { fontSize: 13, fontWeight: "500" },
    avatarTextOwner: { color: "#856404" },
    avatarTextServer: { color: "#2E7D32" },
    userInfo: { flex: 1, marginLeft: 12 },
    userName: { fontSize: 14, fontWeight: "500", color: C.text },
    userMeta: { fontSize: 12, color: C.subtext, marginTop: 2 },
    badge: {
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    badgeOwner: { backgroundColor: "#FFF3CD" },
    badgeServer: { backgroundColor: C.muted },
    badgeText: { fontSize: 11, fontWeight: "500" },
    badgeTextOwner: { color: "#856404" },
    badgeTextServer: { color: C.subtext },
    actions: { flexDirection: "row", gap: 6 },
    iconBtn: {
      width: 34,
      height: 34,
      borderRadius: 8,
      borderWidth: 0.5,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
    },
    iconBtnDanger: {
      width: 34,
      height: 34,
      borderRadius: 8,
      borderWidth: 0.5,
      borderColor: "#CC444444",
      alignItems: "center",
      justifyContent: "center",
    },
    btnPressed: { opacity: 0.6 },
    editForm: {
      backgroundColor: C.background,
      borderRadius: 12,
      padding: 14,
      marginBottom: 4,
    },
    row: { flexDirection: "row", gap: 10 },
    field: { marginBottom: 10 },
    label: { fontSize: 13, color: C.subtext, marginBottom: 6 },
    input: {
      height: 38,
      borderRadius: 10,
      borderWidth: 0.5,
      borderColor: C.border,
      paddingHorizontal: 12,
      fontSize: 14,
      color: C.text,
      backgroundColor: C.surface,
    },
    roleRow: { flexDirection: "row", gap: 8 },
    rolePill: {
      paddingHorizontal: 16,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 0.5,
      borderColor: C.border,
      backgroundColor: C.surface,
    },
    rolePillActive: { backgroundColor: C.brand, borderColor: C.brand },
    rolePillText: { fontSize: 13, color: C.subtext, fontWeight: "500" },
    rolePillTextActive: { color: C.brandTextButton },
    editBtnRow: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 4 },
    btnPrimary: {
      backgroundColor: C.brand,
      borderRadius: 10,
      paddingVertical: 8,
      paddingHorizontal: 20,
      alignItems: "center",
      minWidth: 80,
    },
    btnPrimaryText: { fontSize: 14, fontWeight: "500", color: C.brandTextButton },
    btnSecondary: {
      borderRadius: 10,
      borderWidth: 0.5,
      borderColor: C.border,
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    btnSecondaryText: { fontSize: 14, color: C.text },
  });