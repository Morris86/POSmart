import React, { useMemo } from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";

type Props = {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onPress?: () => void;
};

export default function NavButton({ label, icon, active, onPress }: Props) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        active && styles.itemActive,
        pressed && styles.itemPressed,
      ]}
    >
      <View style={styles.iconWrap}>{icon}</View>
      <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    item: {
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      gap: 4,
      paddingVertical: 10,
      paddingHorizontal: 6,
      borderRadius: 10,
      marginHorizontal: 6,
      marginVertical: 10,
    },
    itemActive: {
      backgroundColor: C.muted,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.border,
    },
    itemPressed: {
      backgroundColor: C.muted,
    },
    iconWrap: {
      alignItems: "center",
      justifyContent: "center",
    },
    label: { color: C.text, fontSize: 13, fontWeight: "600" },
    labelActive: { color: C.text },
  });
