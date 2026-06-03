import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  useWindowDimensions,
  LayoutAnimation,
  Platform,
  UIManager,
  Modal,
  Image,
  KeyboardAvoidingView,
} from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import MenuItemCard from "@/components/menu/MenuItemCard";
import CategoryTabs from "@/components/menu/CategoryTabs";
import type { MenuCategory, MenuItem, MenuItemOptionGroup, MenuItemPOST, MenuItemPUT } from "@/Interfaces/intefaces";
import { useAllItems } from "@/queries/items";
import { useCreateItem } from "@/hooks/Settings/useCreateItem";
import { useUpdateItem } from "@/hooks/Settings/useUpdateItem";
import { useDeleteItem } from "@/hooks/Settings/useDeleteItem";
import { createMenuItemFormData, updateMenuItemFormData } from "@/util/Settings/menuCustomization";
import * as ImagePicker from "expo-image-picker";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function MenuManagementScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const { items, categories, optionGroups } = useAllItems();
  const { width } = useWindowDimensions();
  const numColumns = width >= 1200 ? 5 : width >= 900 ? 4 : 3;
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);
  const [editMenuOpen, setEditMenuOpen] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [originalItem, setOriginalItem] = useState<MenuItem | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftPriceText, setDraftPriceText] = useState("0");
  const [draftCategoryId, setDraftCategoryId] = useState<number>(0);
  const [draftCategory, setDraftCategory] = useState<MenuCategory | undefined>();
  const [draftDescription, setDraftDescription] = useState("");
  const [draftImageUri, setDraftImageUri] = useState<string>("");
  const [draftOptionGroup, setDraftOptionGroup] = useState<MenuItemOptionGroup[]>([]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => (selectedCategoryId === 0 ? true : item.categoryId === selectedCategoryId))
      .filter((item) => (q ? (item.name ?? "").toLowerCase().includes(q) : true));
  }, [items, query, selectedCategoryId]);

  const selectedGroups = useMemo(
    () => optionGroups.filter((g) => draftOptionGroup.some((dg) => dg.id === g.id)),
    [optionGroups, draftOptionGroup]
  );

  const availableGroups = useMemo(
    () => optionGroups.filter((g) => !draftOptionGroup.some((dg) => dg.id === g.id)),
    [optionGroups, draftOptionGroup]
  );

  const { mutateAsync: createItemMutation } = useCreateItem<MenuItemPOST, MenuItem>();
  const { mutateAsync: updateItemMutation } = useUpdateItem<MenuItemPUT, MenuItem>();
  const { mutateAsync: deleteItemMutation } = useDeleteItem<number, MenuItem>();

  const toggleEditMenu = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setEditMenuOpen((v) => !v);
  };

  const parsePrice = (text: string) => {
    const cleaned = text.trim();
    const n = Number(cleaned);
    if (Number.isNaN(n) || n < 0) return null;
    return n;
  };

  const priceValid = useMemo(() => parsePrice(draftPriceText) != null, [draftPriceText]);

  const openCreateModal = () => {
    const fallbackCategory =
      categories.find((c) => c.id === selectedCategoryId && c.id !== 0) ??
      categories.find((c) => c.id !== 0);

    setEditingItemId(null);
    setOriginalItem(null);
    setDraftName("");
    setDraftPriceText("0");
    setDraftCategoryId(fallbackCategory?.id ?? 0);
    setDraftCategory(fallbackCategory);
    setDraftDescription("");
    setDraftImageUri("");
    setDraftOptionGroup([]);
    setIsModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItemId(item.id);
    setOriginalItem(item);
    setDraftName(item.name);
    setDraftPriceText(String(item.price));
    setDraftCategoryId(item.categoryId);
    setDraftCategory(item.category);
    setDraftDescription(item.description ?? "");
    setDraftImageUri(item.imageUrl ?? "");
    setDraftOptionGroup(item.optionGroups ?? []);
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const addGroupTag = (group: MenuItemOptionGroup) => {
    setDraftOptionGroup((prev) => {
      const exists = prev.some((g) => g.id === group.id);
      if (exists) {
        return prev.filter((g) => g.id !== group.id);
      }
      return [...prev, group];
    });
  };

  const removeGroupTag = (id: number) => {
    setDraftOptionGroup((prev) => prev.filter((x) => x.id !== id));
  };

  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? "-";

  const cycleDraftCategory = (dir: 1 | -1) => {
    const list = categories.filter((c) => c.id !== 0);
    if (list.length === 0) return;

    const idx = list.findIndex((c) => c.id === draftCategoryId);
    const safeIdx = idx === -1 ? 0 : idx;
    const next = (safeIdx + dir + list.length) % list.length;

    setDraftCategoryId(list[next].id);
    setDraftCategory(list[next]);
  };

  const onPressUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert("Permission to access media library is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      setDraftImageUri(asset.uri);
    }
  };

  const onSave = async () => {
    const name = draftName.trim();
    if (!name) return;

    const price = parsePrice(draftPriceText);
    if (price == null) return;

    if (editingItemId == null && draftCategory) {
      const formData = createMenuItemFormData(
        {
          id: -1,
          name,
          price,
          categoryId: draftCategoryId,
          category: draftCategory,
          description: draftDescription.trim() || "",
          optionGroups: draftOptionGroup,
        },
        draftImageUri
      );

      await createItemMutation({
        route: "",
        item: {} as MenuItemPOST,
        formData,
        qKey: ["Items"],
      });
    }

    if (editingItemId != null && originalItem && draftCategory) {
      const formData = updateMenuItemFormData(
        {
          oldItem: originalItem,
          newItem: {
            ...originalItem,
            name,
            price,
            categoryId: draftCategoryId,
            description: draftDescription.trim() || "",
            optionGroups: draftOptionGroup,
          },
        },
        draftImageUri
      );

      await updateItemMutation({
        route: "",
        item: {} as MenuItemPUT,
        formData,
        qKey: ["Items"],
      });
    }

    closeModal();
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

          <Text style={styles.title}>Menu Management</Text>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search items..."
          placeholderTextColor="#6B7280"
          style={styles.search}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />

        <Pressable style={styles.createBtn} onPress={openCreateModal}>
          <Text style={styles.createBtnText}>Create New Item</Text>
        </Pressable>

        <View style={styles.editMenuWrap}>
          <Pressable
            style={({ pressed }) => [
              styles.editMenuRow,
              editMenuOpen && styles.editMenuRowOpen,
              pressed && { opacity: 0.85 },
            ]}
            onPress={toggleEditMenu}
          >
            <View style={styles.editMenuRowTextWrap}>
              <Text style={styles.editMenuRowTitle}>Edit Menu</Text>
            </View>
            <Text style={styles.chev}>{editMenuOpen ? "^" : "v"}</Text>
          </Pressable>

          {editMenuOpen && (
            <View style={styles.dropdown}>
              <Pressable
                style={({ pressed }) => [
                  styles.dropdownItem,
                  styles.dropdownItemFirst,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => {
                  setEditMenuOpen(false);
                  router.push("/(tabs)/settings/edit-menu/categories");
                }}
              >
                <Text style={styles.dropdownItemTitle}>Categories</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.dropdownItem, pressed && { opacity: 0.7 }]}
                onPress={() => {
                  setEditMenuOpen(false);
                  router.push("/(tabs)/settings/edit-menu/items");
                }}
              >
                <Text style={styles.dropdownItemTitle}>Items</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.dropdownItem, pressed && { opacity: 0.7 }]}
                onPress={() => {
                  setEditMenuOpen(false);
                  router.push("/(tabs)/settings/edit-menu/option-groups");
                }}
              >
                <Text style={styles.dropdownItemTitle}>Option Groups</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.dropdownItem, pressed && { opacity: 0.7 }]}
                onPress={() => {
                  setEditMenuOpen(false);
                  router.push("/(tabs)/settings/edit-menu/options");
                }}
              >
                <Text style={styles.dropdownItemTitle}>Options</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      <CategoryTabs
        selected={selectedCategoryId}
        onChange={setSelectedCategoryId}
        categories={categories}
      />

      <FlatList
        data={filteredItems}
        key={numColumns}
        numColumns={numColumns}
        keyExtractor={(it) => String(it.id)}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        style={{ zIndex: 0 }}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <MenuItemCard item={item} onPress={() => openEditModal(item)} />
          </View>
        )}
      />

      <Modal
        visible={isModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
        supportedOrientations={["landscape", "landscape-left", "landscape-right"]}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={-300}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />

          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingItemId == null ? "Create Item" : "Edit Item"}</Text>

              <Pressable onPress={closeModal} style={styles.modalCloseBtn} hitSlop={10}>
                <Text style={styles.modalCloseText}>x</Text>
              </Pressable>
            </View>

            <View style={styles.formTopRow}>
              <View style={styles.imageCol}>
                <Text style={styles.modalLabel}>Image</Text>

                <Pressable style={styles.imagePreview} onPress={onPressUpload}>
                  {draftImageUri ? (
                    <Image source={{ uri: draftImageUri }} style={styles.image} />
                  ) : (
                    <Text style={styles.imagePlaceholderText}>Tap to select image</Text>
                  )}
                </Pressable>

                <Pressable style={styles.uploadBtnFull} onPress={onPressUpload}>
                  <Text style={styles.uploadBtnText}>{draftImageUri ? "Change Image" : "Upload Image"}</Text>
                </Pressable>
              </View>

              <View style={styles.rightCol}>
                <Text style={styles.modalLabel}>Item Name</Text>
                <TextInput
                  value={draftName}
                  onChangeText={setDraftName}
                  placeholder="e.g. Cheeseburger"
                  placeholderTextColor="#6B7280"
                  style={styles.modalInput}
                  autoCapitalize="words"
                  autoCorrect={false}
                  returnKeyType="done"
                />

                <Text style={[styles.modalLabel, { marginTop: 12 }]}>Price</Text>
                <TextInput
                  value={draftPriceText}
                  onChangeText={setDraftPriceText}
                  placeholder="0"
                  placeholderTextColor="#6B7280"
                  style={styles.modalInput}
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                />

                <Text style={[styles.modalLabel, { marginTop: 12 }]}>Description (optional)</Text>
                <TextInput
                  value={draftDescription}
                  onChangeText={setDraftDescription}
                  placeholder="Short description..."
                  placeholderTextColor="#6B7280"
                  style={styles.modalInput}
                  autoCapitalize="sentences"
                  autoCorrect
                  returnKeyType="done"
                />
              </View>
            </View>

            <Text style={[styles.modalLabel, { marginTop: 14 }]}>Category</Text>
            <View style={styles.categoryPicker}>
              <Pressable style={styles.modalArrowBtn} onPress={() => cycleDraftCategory(-1)} hitSlop={10}>
                <Text style={styles.modalArrow}>{"<"}</Text>
              </Pressable>

              <View style={styles.pickerValueWrapModal}>
                <Text style={styles.modalMetaValue} numberOfLines={1} ellipsizeMode="tail">
                  {categoryName(draftCategoryId)}
                </Text>
              </View>

              <Pressable style={styles.modalArrowBtn} onPress={() => cycleDraftCategory(1)} hitSlop={10}>
                <Text style={styles.modalArrow}>{">"}</Text>
              </Pressable>
            </View>

            <Text style={[styles.modalLabel, { marginTop: 14 }]}>Option Groups (Tags)</Text>

            <View style={styles.chipWrap}>
              {selectedGroups.length === 0 ? (
                <Text style={styles.emptyChipText}>No option groups assigned yet.</Text>
              ) : (
                selectedGroups.map((g) => (
                  <View key={g.id} style={styles.chip}>
                    <Text style={styles.chipText}>{g.name}</Text>

                    <Pressable onPress={() => removeGroupTag(g.id)} style={styles.chipXBtn} hitSlop={10}>
                      <Text style={styles.chipX}>x</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>

            <View style={styles.addTagRow}>
              <Text style={styles.addTagLabel}>Add</Text>

              <View style={styles.addTagPicker}>
                {availableGroups.length === 0 ? (
                  <Text style={styles.addTagEmpty}>All groups added</Text>
                ) : (
                  availableGroups.slice(0, 10).map((g) => (
                    <Pressable key={g.id} style={styles.addTagBtn} onPress={() => addGroupTag(g)}>
                      <Text style={styles.addTagBtnText}>+ {g.name}</Text>
                    </Pressable>
                  ))
                )}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={closeModal}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.modalSaveBtn, (!draftName.trim() || !priceValid) && { opacity: 0.5 }]}
                onPress={onSave}
                disabled={!draftName.trim() || !priceValid}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>

            {editingItemId != null && (
              <Pressable
                style={styles.modalDeleteBtn}
                onPress={async () => {
                  await deleteItemMutation({ route: "", id: editingItemId, qKey: ["Items"] });
                  closeModal();
                }}
              >
                <Text style={styles.modalDeleteText}>Delete Item</Text>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    gap: 12,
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

  search: {
    flex: 1,
    marginHorizontal: 4,
    height: 50,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#e4e4e4",
    color: "#111827",
    fontSize: 14,
  },

  createBtn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: C.brand,
  },

  createBtnText: {
    color: "white",
    fontWeight: "600",
    fontSize: 16,
  },

  listContent: {
    paddingTop: 12,
    paddingBottom: 16,
  },

  row: {
    gap: 16,
    marginBottom: 16,
  },

  cell: {
    flex: 1,
  },

  editMenuWrap: {
    alignItems: "flex-end",
    position: "relative",
  },

  editMenuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: C.brand,
    minWidth: 140,
  },

  editMenuRowOpen: {
    backgroundColor: C.brand,
  },

  editMenuRowTextWrap: {
    flex: 1,
  },

  editMenuRowTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "white",
  },

  chev: {
    fontSize: 24,
    fontWeight: "500",
    color: "rgba(0,0,0,0.65)",
  },

  dropdown: {
    position: "absolute",
    top: 54,
    right: 0,
    zIndex: 50,
    elevation: 50,
    backgroundColor: "white",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
    overflow: "hidden",
    minWidth: 180,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },

  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.06)",
  },

  dropdownItemFirst: {
    borderTopWidth: 0,
  },

  dropdownItemTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },

  modalCard: {
    width: 760,
    borderRadius: 18,
    backgroundColor: "white",
    padding: 18,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#111827",
  },

  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },

  modalCloseText: {
    fontSize: 16,
    fontWeight: "900",
    color: "#111827",
  },

  modalLabel: {
    fontSize: 16,
    fontWeight: "900",
    color: "#263146",
    marginBottom: 16,
  },

  modalInput: {
    height: 50,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#e4e4e4",
    color: "#111827",
    fontSize: 16,
  },

  formTopRow: {
    flexDirection: "row",
    gap: 24,
    alignItems: "flex-start",
  },

  imageCol: {
    width: 250,
  },

  imagePreview: {
    width: 250,
    height: 250,
    borderRadius: 18,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  image: {
    width: "100%",
    height: "100%",
  },

  imagePlaceholderText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#6B7280",
  },

  uploadBtnFull: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },

  uploadBtnText: {
    color: "white",
    fontWeight: "800",
    fontSize: 14,
  },

  rightCol: {
    flex: 1,
    minWidth: 0,
  },

  categoryPicker: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  modalArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },

  modalArrow: {
    fontSize: 20,
    fontWeight: "900",
    color: "#111827",
  },

  pickerValueWrapModal: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },

  modalMetaValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#111827",
    textAlign: "center",
  },

  chipWrap: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
  },

  emptyChipText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "800",
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  chipText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#111827",
  },

  chipXBtn: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },

  chipX: {
    fontSize: 12,
    fontWeight: "900",
    color: "#111827",
  },

  addTagRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  addTagLabel: {
    width: 50,
    fontSize: 13,
    fontWeight: "900",
    color: "#374151",
  },

  addTagPicker: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },

  addTagBtn: {
    backgroundColor: C.brand,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },

  addTagBtnText: {
    color: "white",
    fontWeight: "900",
    fontSize: 12,
  },

  addTagEmpty: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "800",
  },

  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },

  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },

  modalCancelText: {
    fontWeight: "900",
    color: "#111827",
  },

  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },

  modalSaveText: {
    fontWeight: "900",
    color: "white",
  },

  modalDeleteBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },

  modalDeleteText: {
    fontWeight: "900",
    color: "white",
  },
  });
