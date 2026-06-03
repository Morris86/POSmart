import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import MyAccountSettings from "../../../../components/Settings/Profile/MyAccountSettings";
import TeamSettings from "../../../../components/Settings/Profile/TeamSettings";
import { getUser } from "@/util/Users/userUtils";
import { token } from "@/Interfaces/intefaces";

type Tab = "account" | "team";

export default function SettingsScreen() {

  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const [activeTab, setActiveTab] = useState<Tab>("account");

  // 2. Add state for the user
  const [currentUser, setCurrentUser] = useState<token>();
  const [loading, setLoading] = useState(true);

  // 3. Fetch user in useEffect
  useEffect(() => {
    async function loadUser() {
      const user = await getUser();
      setCurrentUser(user);
      setLoading(false);
    }
    loadUser();
  }, []);

  const showTeamTab = currentUser ? currentUser.role === 'OWNER' : false

  if (!currentUser) {
    return (
      <View style={[styles.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={C.brand} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.pageTitle}>Settings</Text>

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tab, activeTab === "account" && styles.tabActive]}
          onPress={() => setActiveTab("account")}
        >
          <Text style={[styles.tabText, activeTab === "account" && styles.tabTextActive]}>
            My account
          </Text>
        </Pressable>

        {showTeamTab && (
          <Pressable
            style={[styles.tab, activeTab === "team" && styles.tabActive]}
            onPress={() => setActiveTab("team")}
          >
            <Text style={[styles.tabText, activeTab === "team" && styles.tabTextActive]}>
              Team
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.content}>
        {activeTab === "account" && <MyAccountSettings currentUser={currentUser} />}
        {activeTab === "team" && showTeamTab && <TeamSettings />}
      </View>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: C.background,
    },
    pageTitle: {
      fontSize: 26,
      fontWeight: "600",
      color: C.text,
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 12,
    },
    tabBar: {
      flexDirection: "row",
      borderBottomWidth: 0.5,
      borderBottomColor: C.border,
      paddingHorizontal: 16,
    },
    tab: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginRight: 4,
      borderBottomWidth: 2,
      borderBottomColor: "transparent",
    },
    tabActive: {
      borderBottomColor: C.brand,
    },
    tabText: {
      fontSize: 14,
      color: C.subtext,
      fontWeight: "500",
    },
    tabTextActive: {
      color: C.text,
    },
    content: {
      flex: 1,
    },
  });