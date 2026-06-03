import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Image
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/theme/colors";
import { MenuItem, MenuItemOption, MenuItemOptionGroup, OrderItem } from "@/Interfaces/intefaces";


type Props = {
  visible: boolean;
  item: MenuItem | null;
  editMode: OrderItem | undefined;
  optionGroups?: MenuItemOptionGroup[];
  onClose: () => void;
  onConfirm?: (payload: {
    item: MenuItem;
    quantity: number;
    selections: Record<number, MenuItemOption[]>;
    side: MenuItem | undefined,
  }) => void;
};

function hashString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function ItemOptionsModal({
  visible,
  item,
  editMode,
  optionGroups = [],
  onClose,
  onConfirm,
}: Props) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const [quantity, setQuantity] = useState(1);
  const [selections, setSelections] = useState<Record<number, MenuItemOption[]>>({});
  const [side, setSide] = useState<MenuItem | undefined>(undefined)
  const hasAnyOptions = item?.optionGroups && item?.optionGroups.length > 0
  const imageUri = item?.imageUrl?.trim() ?? "";
  const cacheKey = item ? `item-options-${item.id}-${hashString(imageUri || "no-image")}` : "";

  // resets state when a card is opened
  useEffect(() => {
    if (!visible) return;

    setQuantity(editMode?.quantity ?? 1);
    setSide(undefined);

    if (editMode && optionGroups.length > 0 && editMode.options && editMode.options.length > 0) {
      const rebuilt: Record<number, MenuItemOption[]> = {};

      for (const group of optionGroups) {
        // Match regular options
        if (group.options && group.options.length > 0) {
          const matched = group.options.filter(opt =>
            editMode.options!.some(sel => sel.MenuItemOptionId === opt.id)
          );
          if (matched.length > 0) rebuilt[group.id] = matched;
        }

        // Match contained items (sides) — reconstruct the side MenuItem
        if (group.containedItems && group.containedItems.length > 0) {
          const matchedSide = group.containedItems.find(contained =>
            editMode.options!.some(sel => sel.MenuItemOptionId === contained.id)
          );
          if (matchedSide) setSide(matchedSide);
        }
      }

      setSelections(rebuilt);
    } else {
      setSelections({});
    }
  }, [visible, item?.id]);

  // toggles between options if only single choice is allowed, if multiple choice is allowed, toggles multiple
  const handleToggleChoice = (group: MenuItemOptionGroup, option: MenuItemOption) => {
    setSelections(prev => {
      const current = prev[group.id] ?? [];

      // MULTIPLE CHOICE GROUP
      if (group.multiple) {
        const exists = current.some(o => o.id === option.id);

        const next = exists
          ? current.filter(o => o.id !== option.id)
          : [...current, option];

        return { ...prev, [group.id]: next };
      }

      // SINGLE CHOICE GROUP
      return { ...prev, [group.id]: [option] };
    });
  };

  // toggles between menu items when pressed
  const handleToggleSide = (option: MenuItem) => {
    setSide(prev => {
      if (!prev)
        return option
      if (prev.id === option.id)
        return undefined
      return option
    })
  }


  const handleConfirm = () => {
    if (item && onConfirm) {
      onConfirm({
        item,
        quantity,
        selections,
        side
      });
    }
    onClose();
  };



  if (!item) return null;
  return (
    <Modal transparent visible={visible} animationType="fade" supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Close button */}
          <Pressable style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={20} color={C.text} />
          </Pressable>

          <View style={styles.contentRow}>
            {/* LEFT COLUMN */}
            <View style={styles.leftColumn}>
              <View style={styles.imagePlaceholder}>

                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    style={{
                      width: '100%',
                      height: '100%',
                    }}
                  />
                ) : (
                  <Text style={styles.imagePlaceholderText}>No image</Text>
                )}
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Text style={styles.infoIconText}>i</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemPrice}>
                    ${item.price.toFixed(2)}
                  </Text>
                </View>
              </View>

              {item.description ? (
                <Text style={styles.description}>{item.description}</Text>
              ) : (
                <Text style={styles.descriptionMuted}>
                  No description for this item.
                </Text>
              )}
            </View>

            {/* RIGHT COLUMN - holds options and menu options */}
            <View style={styles.rightColumn}>
              {hasAnyOptions ? (
                <ScrollView
                  contentContainerStyle={styles.optionsScroll}
                  showsVerticalScrollIndicator={false}
                >
                  {/* for each optionGroup assigned to the current item */}
                  {optionGroups.map((group) => {

                    if ((!group?.options || group.options.length === 0) && (!group.containedItems || group.containedItems.length === 0)) return null;
                    // If the group has options, they're added to the ItemOption card
                    if (group.options && group.options.length > 0) {
                      return (
                        <View key={group.id} style={styles.optionGroup}>
                          <Text style={styles.optionLabel}>{group.name}</Text>

                          <View style={styles.optionRow}>
                            {/* for each option, if its selected it changes the style */}
                            {group.options.map((option) => {
                              const groupSelections = selections[group.id] ?? [];
                              const isSelected = groupSelections.some(
                                (o) => o.id === option.id
                              );

                              const isPopular = item.popularCombos?.some(combo => combo.options[0] === option.name);

                              return (
                                <Pressable
                                  key={option.id}
                                  onPress={() => handleToggleChoice(group, option)}
                                  style={({ pressed }) => [
                                    styles.optionChip,
                                    isPopular && styles.popularBorder, // Add the special border
                                    isSelected && styles.optionChipSelected,
                                    pressed && styles.optionChipPressed,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.optionChipLabel,
                                      isSelected && styles.optionChipLabelSelected,
                                    ]}
                                  >
                                    {option.name}
                                    {isPopular && " 🔥"} {/* Optional: Add a visual icon */}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      );
                    }
                    // If the group has menu options, they're added to the ItemOption card
                    if (group.containedItems && group.containedItems.length > 0) {
                      return (
                        <View key={group.id} style={styles.optionGroup}>
                          <Text style={styles.optionLabel}>{group.name}</Text>

                          <View style={styles.optionRow}>
                            {/* Similarly to above for each menu option, if it's selected, it changes the style 
                              however, only one can be selected at a time*/}
                            {group.containedItems.map((option) => {
                              const isSelected = side?.id === option.id
                              return (
                                <Pressable
                                  key={option.id}
                                  onPress={() => handleToggleSide(option)}
                                  style={({ pressed }) => [
                                    styles.optionChip,
                                    isSelected && styles.optionChipSelected,
                                    pressed && styles.optionChipPressed,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.optionChipLabel,
                                      isSelected && styles.optionChipLabelSelected,
                                    ]}
                                  >
                                    {option.name}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        </View>
                      );
                    }
                  })}
                </ScrollView>
              ) : (
                // NO OPTIONS → render empty placeholder
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: C.subtext, fontSize: 16, fontStyle: "italic" }}>
                    No options available
                  </Text>
                </View>
              )}

              {/* Footer area (unchanged) */}
              <View style={styles.footerRow}>
                <View style={styles.quantityWrap}>
                  <Pressable
                    style={styles.qtyButton}
                    onPress={() => setQuantity((q) => (q > 1 ? q - 1 : 1))}
                  >
                    <Text style={styles.qtyButtonLabel}>−</Text>
                  </Pressable>

                  <Text style={styles.quantityValue}>{quantity}</Text>

                  <Pressable
                    style={styles.qtyButton}
                    onPress={() => setQuantity((q) => q + 1)}
                  >
                    <Text style={styles.qtyButtonLabel}>+</Text>
                  </Pressable>
                </View>

                <View style={{ flex: 1 }} />

                <Pressable style={styles.confirmButton} onPress={handleConfirm}>
                  {(editMode && editMode.menuItemId === item.id) ? (
                    <>
                      <Text style={styles.confirmButtonLabel}>Update</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.confirmButtonLabel}>Confirm</Text>
                    </>
                  )}

                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const CARD_MAX_WIDTH = 900;

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.35)",
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 24,
    },
    card: {
      width: "100%",
      maxWidth: CARD_MAX_WIDTH,
      backgroundColor: C.surface,
      borderRadius: 24,
      padding: 24,
      shadowColor: "#000",
      shadowOpacity: 0.2,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 6,
      position: "relative",
    },
    closeButton: {
      position: "absolute",
      top: 12,
      right: 12,
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.surface,
    },
    contentRow: {
      flexDirection: "row",
      gap: 24,
      marginTop: 8,
    },
    leftColumn: {
      flex: 1,
    },
    rightColumn: {
      flex: 1,
    },
    imagePlaceholder: {
      width: "100%",
      alignSelf: "center",
      aspectRatio: 1,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: "#f5f5f5",
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    imagePlaceholderText: {
      color: C.subtext,
      fontSize: 14,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
      gap: 10,
    },
    infoIcon: {
      width: 28,
      height: 28,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 32,
    },
    infoIconText: {
      fontSize: 18,
      color: C.subtext,
      fontWeight: "600",
    },
    itemName: {
      fontSize: 30,
      fontWeight: "600",
      color: C.text,
    },
    itemPrice: {
      marginTop: 2,
      fontSize: 24,
      fontWeight: "600",
      color: C.subtext,
    },
    description: {
      marginTop: 0,
      fontSize: 16,
      lineHeight: 18,
      marginLeft: 20,
      color: C.subtext,
    },
    descriptionMuted: {
      marginTop: 0,
      fontSize: 16,
      lineHeight: 18,
      marginLeft: 40,
      color: C.subtext,
      fontStyle: "italic",
    },
    optionsScroll: {
      paddingBottom: 12,
    },
    optionGroup: {
      marginBottom: 16,
    },
    popularBorder: {
      borderWidth: 2,
      borderColor: '#FFD700', // Gold or your brand's "popular" color
      borderStyle: 'solid',  // Makes it stand out from standard borders
    },
    optionLabel: {
      marginBottom: 16,
      fontSize: 24,
      fontWeight: "600",
      color: C.text,
    },
    optionRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    optionChip: {
      borderRadius: 10,
      borderWidth: 2,
      borderColor: C.border,
      paddingHorizontal: 12,
      paddingVertical: 6,
      backgroundColor: C.surface,
    },
    optionChipSelected: {
      backgroundColor: C.brand,
      borderColor: C.brand,
    },
    optionChipPressed: {
      opacity: 0.85,
    },
    optionChipLabel: {
      fontSize: 18,
      fontWeight: "400",
      color: C.text,
    },
    optionChipLabelSelected: {
      color: C.brandTextButton,
    },
    footerRow: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 8,
    },
    quantityWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    qtyButton: {
      width: 48,
      height: 48,
      borderRadius: 30,
      borderWidth: 2,
      borderColor: C.border,
      alignItems: "center",
      justifyContent: "center",
    },
    qtyButtonLabel: {
      fontSize: 24,
      color: C.text,
      fontWeight: "500",
    },
    quantityValue: {
      minWidth: 24,
      textAlign: "center",
      fontSize: 24,
      fontWeight: "600",
      color: C.text,
    },
    confirmButton: {
      borderRadius: 20,
      paddingHorizontal: 50,
      paddingVertical: 10,
      backgroundColor: C.brand,
    },
    confirmButtonLabel: {
      color: C.brandTextButton,
      fontSize: 20,
      fontWeight: "600",
    },
  });
