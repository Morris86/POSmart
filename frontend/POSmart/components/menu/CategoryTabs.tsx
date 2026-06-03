import React, { useMemo } from "react";
import { View, Pressable, Text, StyleSheet } from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import { MenuCategory } from "@/Interfaces/intefaces";



type Props = {
  selected: number;
  onChange: (category: number) => void;
  categories: MenuCategory[]
};

export default function CategoryTabs({ selected, onChange, categories }: Props) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);

  return (
    <View style={styles.row}>
      {categories.map((cat) => {
        const active = cat.id === selected
        return (
          <Pressable
            key={cat.id}
            onPress={() => onChange(cat.id)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && styles.chipPressed,
            ]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>
              {cat.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  chipActive: {
    backgroundColor: C.muted,
    borderColor: C.brand,
  },
  chipPressed: {
    opacity: 0.85,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: C.subtext,
  },
  labelActive: {
    color: C.brand,
  },
  });
