import React, { useMemo } from "react";
import { SafeAreaView, StatusBar, View, StyleSheet } from "react-native";
import Sidebar from "./layout/Sidebar";
import { useIPadLayout } from "@/lib/ipadLayout";
import { ThemeColors, useTheme } from "@/theme/colors";

type Props = {
  children: React.ReactNode;
  onLogout?: () => void;
};

export default function AppShell({ children, onLogout }: Props) {
  const L = useIPadLayout();
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.row}>
        {/* Sidebar pinned to the left edge */}
        <Sidebar width={L.sidebar} onLogout={onLogout} />

        {/* Main content area with padding + card */}
        <View
          style={[
            styles.mainOuter,
            {
              paddingHorizontal: L.padding, // keep side padding
              paddingVertical: 0,           // remove top/bottom padding
            },
          ]}
        >
          <View
            style={[
              styles.mainCard,
              { borderRadius: L.radius },
            ]}
          >
            {children}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: C.background,
    },
    row: {
      flex: 1,
      flexDirection: "row",
    },
    mainOuter: {
      flex: 1,
    },
    mainCard: {
      flex: 1,
      backgroundColor: C.surface,
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 4 },
      overflow: "hidden",
    },
  });
