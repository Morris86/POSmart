import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
} from "react-native";
import { Href, useRouter } from "expo-router";
import { ThemeColors, useTheme } from "@/theme/colors";
import { getRole } from "@/util/Users/userUtils";

type SettingRowType = "navigation" | "toggle" | "info";

type SettingRowProps = {
  C: ThemeColors;
  styles: ReturnType<typeof createStyles>;
  type: SettingRowType;
  title: string;
  subtitle?: string;
  iconLabel: string;
  iconBg: string;
  value?: boolean;
  onToggle?: (value: boolean) => void;
  onPress?: () => void;
  rightText?: string;
};

export default function SettingsScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoSync, setAutoSync] = useState(true);
  const router = useRouter();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <SectionHeader label="Account" styles={styles} />
        <View style={styles.card}>
          <SettingRow
            C={C}
            styles={styles}
            type="navigation"
            title="Stripe"
            subtitle="View and edit your account"
            iconLabel={"\uD83D\uDC64"}
            iconBg="#4C6FFF"
            onPress={() => router.push('/(tabs)/settings/stripe/connect')}
          />
          <SettingRow
            C={C}
            styles={styles}
            type="navigation"
            title="Sign-in & Security"
            subtitle="Password, sessions"
            iconLabel={"\uD83D\uDC64"}
            iconBg="#4C6FFF"
            onPress={() => router.push('/(tabs)/settings/Profile/Settings')}
          />
        </View>

        <SectionHeader label="Restaurant" styles={styles} />
        <View style={styles.card}>
          <SettingRow
            C={C}
            styles={styles}
            type="navigation"
            title="Menu Management"
            subtitle="Categories, items, modifiers"
            iconLabel={"\uD83C\uDF54"}
            iconBg="#34C759"
            onPress={async () => {
              const role = await getRole();
              if (role !== "OWNER") {
                Alert.alert("Permissions Error", "Only owners can edit the menu", [
                  { text: "Cancel", style: "cancel" },
                  { text: "OK", onPress: () => console.log("OK pressed") },
                ]);
              } else {
                router.push("/(tabs)/settings/menu-management");
              }
            }}
          />
          <SettingRow
            C={C}
            styles={styles}
            type="navigation"
            title="Table Layout Management"
            subtitle="Add / move / resize tables"
            iconLabel={"\uD83E\uDE91"}
            iconBg="#0A84FF"
            onPress={async () => {
              const role = await getRole();
              if (role !== "OWNER") {
                Alert.alert("Permissions Error", "Only owners can edit tables", [
                  { text: "Cancel", style: "cancel" },
                  { text: "OK", onPress: () => console.log("OK pressed") },
                ]);
              } else {
                router.push("/(tabs)/settings/table-layout");
              }
            }}
          />
        </View>

        <SectionHeader label="Display & Behavior" styles={styles} />
        <View style={styles.card}>
          <SettingRow
            C={C}
            styles={styles}
            type="navigation"
            title="Customize Theme"
            subtitle="Pick your accent color and preview it"
            iconLabel={"\uD83C\uDFA8"}
            iconBg="#5856D6"
            onPress={() => router.push("/(tabs)/settings/customize-theme")}
          />
        </View>


        <View style={{ height: 24 }} />
      </ScrollView>
    </View>
  );
}

function SectionHeader({
  label,
  styles,
}: {
  label: string;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>{label}</Text>
    </View>
  );
}

function SettingRow(props: SettingRowProps) {
  const {
    C,
    styles,
    type,
    title,
    subtitle,
    iconLabel,
    iconBg,
    value,
    onToggle,
    onPress,
    rightText,
  } = props;

  if (type === "toggle") {
    return (
      <View style={styles.row}>
        <View style={[styles.iconTile, { backgroundColor: iconBg }]}>
          <Text style={styles.iconLabel}>{iconLabel}</Text>
        </View>

        <View style={styles.rowText}>
          <Text style={styles.rowTitle}>{title}</Text>
          {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
        </View>

        <Switch
          value={!!value}
          onValueChange={onToggle}
          trackColor={{ false: "#D1D1D6", true: C.brand }}
          thumbColor="#FFFFFF"
        />
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
    >
      <View style={[styles.iconTile, { backgroundColor: iconBg }]}>
        <Text style={styles.iconLabel}>{iconLabel}</Text>
      </View>

      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>

      {type === "info" && rightText && <Text style={styles.infoText}>{rightText}</Text>}
      {type === "navigation" && <Text style={styles.chevron}>{"\u203A"}</Text>}
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: C.background,
      paddingHorizontal: 24,
      paddingVertical: 16,
    },

    header: {
      marginBottom: 0,
    },
    title: {
      fontSize: 30,
      fontWeight: "700",
      color: C.text,
    },

    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 16,
    },

    sectionHeader: {
      marginTop: 16,
      marginBottom: 6,
    },
    sectionHeaderText: {
      fontSize: 13,
      fontWeight: "600",
      color: C.subtext,
    },

    card: {
      borderRadius: 16,
      backgroundColor: C.surface,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: C.border,
    },

    row: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: C.border,
    },
    rowPressed: {
      opacity: 0.9,
    },
    iconTile: {
      width: 32,
      height: 32,
      borderRadius: 8,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 12,
    },
    iconLabel: {
      fontSize: 18,
    },

    rowText: {
      flex: 1,
    },
    rowTitle: {
      fontSize: 15,
      fontWeight: "500",
      color: C.text,
    },
    rowSubtitle: {
      fontSize: 12,
      color: C.subtext,
      marginTop: 2,
    },

    chevron: {
      fontSize: 20,
      color: "#C7C7CC",
      marginLeft: 8,
    },

    infoText: {
      fontSize: 14,
      color: C.subtext,
    },
  });

