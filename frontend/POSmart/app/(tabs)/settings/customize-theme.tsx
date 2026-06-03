import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ThemeColors, useTheme, useThemeController } from "@/theme/colors";

const COLOR_OPTIONS = [
  "#0D6EFD",
  "#22C55E",
  "#F59E0B",
  "#8B5CF6",
  "#06B6D4",
  "#EC4899",
  "#111827",
];

export default function CustomizeThemeScreen() {
  const router = useRouter();
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const { accentColor, saveAccentColor } = useThemeController();
  const [selectedColor, setSelectedColor] = useState(accentColor);

  useEffect(() => {
    setSelectedColor(accentColor);
  }, [accentColor]);

  const previewTheme = useMemo(
    () => ({
      brand: selectedColor,
      brandSoft: `${selectedColor}1A`,
      text: C.text,
      subtext: C.subtext,
      surface: C.surface,
      background: C.background,
      border: C.border,
    }),
    [selectedColor, C.background, C.border, C.subtext, C.surface, C.text]
  );

  const saveTheme = async () => {
    try {
      await saveAccentColor(selectedColor);
      Alert.alert("Theme Saved", "Your accent color has been saved for this device.");
    } catch {
      Alert.alert("Unable to Save", "Please try again.");
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerRow}>
        <View style={styles.leftHeader}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.backIcon}>{"\u2039"}</Text>
          </Pressable>

          <Text style={styles.title}>Customize Theme</Text>
        </View>

        <Pressable style={styles.saveBtn} onPress={saveTheme}>
          <Text style={styles.saveBtnText}>Save</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Accent Color</Text>
          <Text style={styles.cardSubtitle}>Choose a color for key buttons and highlights.</Text>

          <View style={styles.swatchGrid}>
            {COLOR_OPTIONS.map((color) => {
              const isActive = color.toLowerCase() === selectedColor.toLowerCase();

              return (
                <Pressable
                  key={color}
                  onPress={() => setSelectedColor(color)}
                  style={[
                    styles.swatch,
                    { backgroundColor: color },
                    isActive && styles.swatchSelected,
                  ]}
                >
                  {isActive ? <Text style={styles.swatchCheck}>{"\u2713"}</Text> : null}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.hexLabel}>Selected: {selectedColor}</Text>
        </View>

        <View style={[styles.card, styles.previewCard]}>
          <Text style={styles.cardTitle}>Preview</Text>
          <Text style={styles.cardSubtitle}>Compact POS preview for menu, tables, and customization.</Text>

          <View style={[styles.previewShell, { backgroundColor: previewTheme.surface }]}>
            <View style={styles.previewTopBar}>
              <Text style={[styles.previewTitle, { color: previewTheme.text }]}>POSmart</Text>
              <View style={[styles.badge, { backgroundColor: previewTheme.brandSoft }]}>
                <Text style={[styles.badgeText, { color: previewTheme.brand }]}>Live</Text>
              </View>
            </View>

            <View style={styles.previewNavRow}>
              <View style={[styles.previewTab, { borderColor: previewTheme.brand, backgroundColor: previewTheme.brandSoft }]}>
                <Text style={[styles.previewTabTextActive, { color: previewTheme.brand }]}>Menu</Text>
              </View>
              <View style={[styles.previewTab, { borderColor: previewTheme.border }]}>
                <Text style={[styles.previewTabText, { color: previewTheme.subtext }]}>Tables</Text>
              </View>
              <View style={[styles.previewTab, { borderColor: previewTheme.border }]}>
                <Text style={[styles.previewTabText, { color: previewTheme.subtext }]}>Customization</Text>
              </View>
            </View>

            <View style={styles.previewContentRow}>
              <View style={[styles.previewPanel, { borderColor: previewTheme.border }]}>
                <Text style={[styles.previewPanelTitle, { color: previewTheme.text }]}>Menu</Text>
                <View style={[styles.previewInput, { borderColor: previewTheme.border }]}>
                  <Text style={[styles.previewInputText, { color: previewTheme.subtext }]}>Search items...</Text>
                </View>

                <View style={styles.previewMenuList}>
                  <View style={[styles.previewMenuItem, { borderColor: previewTheme.border }]}>
                    <Text style={[styles.previewMenuName, { color: previewTheme.text }]}>Classic Burger</Text>
                    <Text style={[styles.previewMenuPrice, { color: previewTheme.brand }]}>$9.99</Text>
                  </View>
                  <View style={[styles.previewMenuItem, { borderColor: previewTheme.border }]}>
                    <Text style={[styles.previewMenuName, { color: previewTheme.text }]}>Crispy Fries</Text>
                    <Text style={[styles.previewMenuPrice, { color: previewTheme.brand }]}>$3.99</Text>
                  </View>
                </View>
              </View>

              <View style={styles.previewRightColumn}>
                <View style={[styles.previewPanel, { borderColor: previewTheme.border }]}>
                  <Text style={[styles.previewPanelTitle, { color: previewTheme.text }]}>Tables</Text>
                  <View style={styles.previewTableGrid}>
                    <View style={[styles.previewTableCell, { backgroundColor: previewTheme.brandSoft, borderColor: previewTheme.brand }]}>
                      <Text style={[styles.previewTableCellText, { color: previewTheme.brand }]}>T1</Text>
                    </View>
                    <View style={[styles.previewTableCell, { borderColor: previewTheme.border }]}>
                      <Text style={[styles.previewTableCellText, { color: previewTheme.subtext }]}>T2</Text>
                    </View>
                    <View style={[styles.previewTableCell, { borderColor: previewTheme.border }]}>
                      <Text style={[styles.previewTableCellText, { color: previewTheme.subtext }]}>T3</Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.previewPanel, { borderColor: previewTheme.border }]}>
                  <Text style={[styles.previewPanelTitle, { color: previewTheme.text }]}>Menu Customization</Text>
                  <View style={styles.previewButtonsRow}>
                    <Pressable style={[styles.previewPrimaryBtn, { backgroundColor: previewTheme.brand }]}>
                      <Text style={styles.previewPrimaryText}>Save Changes</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.previewSecondaryBtn,
                        {
                          borderColor: previewTheme.brand,
                          backgroundColor: previewTheme.brandSoft,
                        },
                      ]}
                    >
                      <Text style={[styles.previewSecondaryText, { color: previewTheme.brand }]}>Preview</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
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

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  leftHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },

  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#e6e6e6",
  },

  backIcon: {
    fontSize: 28,
    lineHeight: 28,
    fontWeight: "500",
  },

  title: {
    fontSize: 30,
    fontWeight: "700",
    color: C.text,
  },

  saveBtn: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },

  saveBtnText: {
    color: "white",
    fontSize: 15,
    fontWeight: "700",
  },

  content: {
    flexGrow: 1,
    gap: 12,
    paddingBottom: 20,
  },

  card: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    padding: 16,
  },

  previewCard: {
    flex: 1,
    minHeight: 380,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: C.text,
  },

  cardSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: C.subtext,
  },

  swatchGrid: {
    marginTop: 16,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },

  swatch: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },

  swatchSelected: {
    borderColor: "#111827",
  },

  swatchCheck: {
    color: "white",
    fontSize: 20,
    fontWeight: "700",
  },

  hexLabel: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "600",
    color: C.text,
  },

  previewShell: {
    flex: 1,
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
  },

  previewTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  previewTitle: {
    fontSize: 16,
    fontWeight: "700",
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },

  previewNavRow: {
    flexDirection: "row",
    gap: 8,
  },

  previewTab: {
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  previewTabText: {
    fontSize: 12,
    fontWeight: "600",
  },

  previewTabTextActive: {
    fontSize: 12,
    fontWeight: "700",
  },

  previewContentRow: {
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 260,
  },

  previewPanel: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    gap: 8,
    backgroundColor: "#FFFFFF",
  },

  previewPanelTitle: {
    fontSize: 12,
    fontWeight: "700",
  },

  previewRightColumn: {
    flex: 1,
    gap: 10,
  },

  previewInput: {
    height: 36,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    justifyContent: "center",
  },

  previewInputText: {
    fontSize: 12,
  },

  previewMenuList: {
    gap: 8,
  },

  previewMenuItem: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  previewMenuName: {
    fontSize: 12,
    fontWeight: "600",
  },

  previewMenuPrice: {
    fontSize: 12,
    fontWeight: "700",
  },

  previewTableGrid: {
    flexDirection: "row",
    gap: 8,
  },

  previewTableCell: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  previewTableCellText: {
    fontSize: 12,
    fontWeight: "700",
  },

  previewButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },

  previewPrimaryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  previewPrimaryText: {
    color: "white",
    fontWeight: "700",
    fontSize: 13,
  },

  previewSecondaryBtn: {
    height: 40,
    minWidth: 92,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },

  previewSecondaryText: {
    fontWeight: "700",
    fontSize: 13,
  },
  });
