import { View, Pressable, Text, Alert } from "react-native";
import React, { useMemo } from "react";
import { router, type Href } from "expo-router";
import NavButton from "./NavButton";
import { useTheme } from "@/theme/colors";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import { useNavigationPath } from "@/lib/navigationContext";

type Props = {
  onLogout?: () => void;
  width?: number; // receives width from AppShell
};

type NavItem = {
  label: string;
  path: Href;
  icon: (active: boolean) => React.ReactNode;
};

export default function Sidebar({ onLogout, width = 260}: Props) {
  const C = useTheme();
  const {selectedPath, setSelectedPath} = useNavigationPath()
  const navItems: readonly NavItem[] = useMemo(
    () => [
      {
        label: "Menu",
        path: "/(tabs)/menu",
        icon: (active) => (
          <MaterialIcons
            name="restaurant-menu"
            size={22}
            color={active ? C.brand : C.subtext}
          />
        ),
      },
      {
        label: "Tables",
        path: "/(tabs)/tables",
        icon: (active) => (
          <MaterialIcons
            name="table-restaurant"
            size={22}
            color={active ? C.brand : C.subtext}
          />
        ),
      },
      {
        label: "Orders",
        path: "/(tabs)/orders",
        icon: (active) => (
          <Ionicons
            name="receipt-outline"
            size={22}
            color={active ? C.brand : C.subtext}
          />
        ),
      },
      {
        label: "Payment",
        path: "/(tabs)/payment",
        icon: (active) => (
          <Ionicons
            name="receipt-outline"
            size={22}
            color={active ? C.brand : C.subtext}
          />
        ),
      },
      {
        label: "Settings",
        path: "/(tabs)/settings",
        icon: (active) => (
          <Ionicons
            name="settings-outline"
            size={22}
            color={active ? C.brand : C.subtext}
          />
        ),
      },
    ],
    [C.brand, C.subtext]
  );

  const handleLogoutPress = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: onLogout },
      ]
    );
  };

  return (
    <View
      style={{
        width,
        backgroundColor: C.surface,
        borderRightWidth: 1,
        borderRightColor: C.border,
        paddingTop: 12,
        paddingBottom: 12,
        flexDirection: "column",

        // Rounded inner corners
        borderTopRightRadius: 18,
        borderBottomRightRadius: 18,
        overflow: "hidden", // Required so UI content clips to radius
      }}
    >
      {/* Logo / Title */}
      <View style={{ paddingVertical: 10, alignItems: "center" }}>
        <Text style={{ color: C.text, fontWeight: "800", fontSize: 18 }}>
          POSmart
        </Text>
      </View>

      {/* Nav items */}
      <View>
        {navItems.map((n) => {
          const isActive = selectedPath === n.path;

          return (
            <NavButton
              key={String(n.path)}
              label={n.label}
              active={isActive}
              onPress={() => {
                setSelectedPath(n.path);   // remember which one was clicked
                router.push(n.path);       // navigate like before
              }}
              icon={n.icon(isActive)}
            />
          );
        })}
      </View>

      {/* Spacer */}
      <View style={{ flex: 1 }} />

      {/* Log Out */}
      <Pressable
        onPress={handleLogoutPress}
        style={{
          paddingVertical: 14,
          paddingHorizontal: 8,
          alignItems: "center",
          marginTop: 8,
          borderTopWidth: 1,
          borderTopColor: C.border,
        }}
        accessibilityRole="button"
      >
        <Text style={{ color: C.danger, fontSize: 13, fontWeight: "700" }}>
          Log Out
        </Text>
      </Pressable>
    </View>
  );
}
