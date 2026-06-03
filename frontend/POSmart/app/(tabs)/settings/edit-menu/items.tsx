import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  Modal,
  Image,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useAllItems } from "@/queries/items";
import { MenuCategory, MenuItem, MenuItemOptionGroup, MenuItemPOST, MenuItemPUT } from "@/Interfaces/intefaces";
import { useCreateItem } from "@/hooks/Settings/useCreateItem";
import { useUpdateItem } from "@/hooks/Settings/useUpdateItem";
import { useDeleteItem } from "@/hooks/Settings/useDeleteItem";
import * as ImagePicker from 'expo-image-picker';
import { createMenuItemFormData, updateMenuItemFormData } from "@/util/Settings/menuCustomization";


type Category = {
  id: number;
  name: string;
};

type MenuItemRow = {
  id: number;
  name: string;
  price: number;
  categoryId: number;
  description?: string;

  // When wired later, this can come from backend:
  // optionGroupIds?: number[];
};

export default function EditItemsScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const { items, isLoading, categories, optionGroups } = useAllItems()
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [originalItem, setOriginalItem] = useState<MenuItem | null>(null)
  const [response, setResponse] = useState<MenuItem>()
  const [error, setError] = useState<string>()

  // Draft fields
  const [draftName, setDraftName] = useState("");
  const [draftPriceText, setDraftPriceText] = useState("0");
  const [draftCategoryId, setDraftCategoryId] = useState<number>(0);
  const [category, setCategory] = useState<MenuCategory>()
  const [draftDescription, setDraftDescription] = useState("");
  const [draftImageUri, setDraftImageUri] = useState<string>(""); // UI-only

  // Tag assignment (Option Groups attached to item)
  const [draftOptionGroup, setDraftOptionGroup] = useState<MenuItemOptionGroup[]>([]);

  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? "—";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => (selectedCategoryId === 0 ? true : i.categoryId === selectedCategoryId))
      .filter((i) => (q ? i.name.toLowerCase().includes(q) : true));
  }, [items, query, selectedCategoryId]);

  const parsePrice = (text: string) => {
    const cleaned = text.trim();
    const n = Number(cleaned);
    if (Number.isNaN(n) || n < 0) return null;
    return n;
  };
  const priceValid = useMemo(() => parsePrice(draftPriceText) != null, [draftPriceText]);

  const selectedGroups = useMemo(
    () =>
      optionGroups.filter(g =>
        draftOptionGroup.some(dg => dg.id === g.id)
      ),
    [optionGroups, draftOptionGroup]
  );
  const availableGroups = useMemo(
    () =>
      optionGroups.filter(g =>
        !draftOptionGroup.some(dg => dg.id === g.id)
      ),
    [optionGroups, draftOptionGroup]
  );


  const addGroupTag = (optionGroup: MenuItemOptionGroup) => {
    setDraftOptionGroup(prev => {
      const exists = prev.some(g => g.id === optionGroup.id);

      if (exists) {
        return prev.filter(g => g.id !== optionGroup.id);
      }

      return [...prev, optionGroup];
    });
  };


  const removeGroupTag = (id: number) => {
    setDraftOptionGroup((prev) => prev.filter((x) => x.id !== id));
  };

  const openCreateModal = () => {
    setEditingItemId(null);
    setDraftName("");
    setDraftPriceText("0");
    setDraftCategoryId(selectedCategoryId === 0 ? 10 : selectedCategoryId);
    setCategory(categories.find(cat => cat.id === selectedCategoryId))
    setDraftDescription("");
    setDraftImageUri("");
    setDraftOptionGroup([]);
    setIsModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItemId(item.id);
    setOriginalItem(item)
    setDraftName(item.name);
    setDraftPriceText(String(item.price));
    setDraftCategoryId(item.categoryId);
    setCategory(item.category)
    setDraftDescription(item.description ?? "");
    setDraftImageUri(item.imageUrl ?? "");
    setDraftOptionGroup(item.optionGroups ? item.optionGroups : []);
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const { mutateAsync: useCreateItemMutation } = useCreateItem<MenuItemPOST, MenuItem>(
    (response: MenuItem) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )
  const { mutateAsync: useUpdateItemMutation } = useUpdateItem<MenuItemPUT, MenuItem>(
    (response: MenuItem) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )
  const { mutateAsync: useDeleteItemMutation } = useDeleteItem<number, MenuItem>(
    (response: MenuItem) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )

  const onSave = async () => {
    const name = draftName.trim();
    if (!name) return;

    const price = parsePrice(draftPriceText);
    if (price == null) return;

    if (editingItemId == null && category) {
      const formData = createMenuItemFormData({
        name,
        price,
        categoryId: draftCategoryId,
        description: draftDescription.trim() || "",
        optionGroups: draftOptionGroup,
        id: -1,
        category: category
      }, draftImageUri);

      const createdItem = await useCreateItemMutation({
        route: '',
        item: {} as MenuItemPOST,
        formData,
        qKey: ['Items']
      });

    } else {
      if (originalItem && category && editingItemId) {
        const formData = updateMenuItemFormData({
          oldItem: originalItem,
          newItem: {
            ...originalItem,
            name,
            price,
            categoryId: draftCategoryId,
            description: draftDescription.trim() || "",
            optionGroups: draftOptionGroup,
          }
        }, draftImageUri);

        const updItem = await useUpdateItemMutation({
          route: '',
          item: {} as MenuItemPUT,
          formData,
          qKey: ['Items']
        });

      }
    }

    closeModal();
  };


  const cycleCategory = (dir: 1 | -1) => {
    const list = categories;
    const idx = list.findIndex((c) => c.id === selectedCategoryId);
    const next = (idx + dir + list.length) % list.length;
    setCategory(list[next])
    setSelectedCategoryId(list[next].id);
  };

  const cycleDraftCategory = (dir: 1 | -1) => {
    const list = categories.filter((c) => c.id !== 0);
    const idx = list.findIndex((c) => c.id === draftCategoryId);
    const safeIdx = idx === -1 ? 0 : idx;
    const next = (safeIdx + dir + list.length) % list.length;
    setDraftCategoryId(list[next].id);
  };

  const formatPrice = (n: number) => `$${n.toFixed(2)}`;

  const onPressUpload = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      alert("Permission to access media library is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], // ✅ new API
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      const asset = result.assets[0];
      setDraftImageUri(asset.uri);
    }
  };



  return (
    <View style={styles.screen}>
      <View style={styles.headerRow}>
        <View style={styles.Header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>
          <Text style={styles.title}>Items</Text>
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
      </View>

      {/* Category filter row (slimmer + arrows fixed) */}
      <View style={styles.filterRow}>
        <Text style={styles.filterLabel}>Category</Text>

        <View style={styles.filterPicker}>
          <Pressable style={styles.filterArrowBtn} onPress={() => cycleCategory(-1)} hitSlop={10}>
            <Text style={styles.filterArrow}>‹</Text>
          </Pressable>

          <View style={styles.pickerValueWrap}>
            <Text style={styles.filterValue} numberOfLines={1} ellipsizeMode="tail">
              {categoryName(selectedCategoryId)}
            </Text>
          </View>

          <Pressable style={styles.filterArrowBtn} onPress={() => cycleCategory(1)} hitSlop={10}>
            <Text style={styles.filterArrow}>›</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => { openEditModal(item) }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{item.name}</Text>
              <Text style={styles.rowSub}>
                {formatPrice(item.price)} • {categoryName(item.categoryId)}
              </Text>
            </View>
            <Text style={styles.chev}>›</Text>
          </Pressable>
        )}
      />

      <Modal visible={isModalOpen} transparent animationType="fade" onRequestClose={closeModal} supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}>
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
                <Text style={styles.modalCloseText}>✕</Text>
              </Pressable>
            </View>

            {/* ROW 1: Image (left) + Name/Price/Description (right) */}
            <View style={styles.formTopRow}>
              {/* Left: image + upload underneath */}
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
                  <Text style={styles.uploadBtnText}>
                    {draftImageUri ? "Change Image" : "Upload Image"}
                  </Text>
                </Pressable>
              </View>


              {/* Right: name (top) + price (under) + description (under) */}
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

                <Text style={[styles.hint, { marginTop: 8 }]}>
                </Text>
              </View>
            </View>

            {/* Category */}
            <Text style={[styles.modalLabel, { marginTop: 14 }]}>Category</Text>
            <View style={styles.categoryPicker}>
              <Pressable style={styles.modalArrowBtn} onPress={() => cycleDraftCategory(-1)} hitSlop={10}>
                <Text style={styles.modalArrow}>‹</Text>
              </Pressable>

              <View style={styles.pickerValueWrapModal}>
                <Text style={styles.modalMetaValue} numberOfLines={1} ellipsizeMode="tail">
                  {categoryName(draftCategoryId)}
                </Text>
              </View>

              <Pressable style={styles.modalArrowBtn} onPress={() => cycleDraftCategory(1)} hitSlop={10}>
                <Text style={styles.modalArrow}>›</Text>
              </Pressable>
            </View>

            {/* Option Groups */}
            <Text style={[styles.modalLabel, { marginTop: 14 }]}>Option Groups (Tags)</Text>

            <View style={styles.chipWrap}>
              {selectedGroups.length === 0 ? (
                <Text style={styles.emptyChipText}>No option groups assigned yet.</Text>
              ) : (
                selectedGroups.map((g) => (
                  <View key={g.id} style={styles.chip}>
                    <Text style={styles.chipText}>{g.name}</Text>

                    <Pressable onPress={() => removeGroupTag(g.id)} style={styles.chipXBtn} hitSlop={10}>
                      <Text style={styles.chipX}>✕</Text>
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
              <Pressable style={styles.modalDeleteBtn} onPress={async () => {
                await useDeleteItemMutation({ route: '', id: editingItemId, qKey: ['Items'] })
                closeModal()
              }}>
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
    backgroundColor: "white",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 30,
    marginBottom: 12,
  },
  Header: {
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
  backIcon: { fontSize: 28, lineHeight: 28, fontWeight: "500" },

  title: { fontSize: 30, fontWeight: "700", color: C.text },

  createBtn: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: C.brand,
  },
  createBtnText: { color: "white", fontWeight: "600", fontSize: 16 },

  search: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#e4e4e4",
    color: "#111827",
    fontSize: 14,
  },

  // Slim category filter bar
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 6,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "900",
    color: "#111827",
    width: 80,
  },
  filterPicker: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#e5e7eb8c",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    gap: 8,
    maxWidth: 880,
  },
  filterArrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  filterArrow: { fontSize: 20, fontWeight: "900", color: "#111827" },
  filterValue: { fontSize: 15, fontWeight: "900", color: "#111827", textAlign: "center" },

  pickerValueWrap: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },

  row: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  rowTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
  rowSub: { marginTop: 4, fontSize: 13, color: "#6B7280" },
  chev: { fontSize: 28, color: "#9CA3AF", fontWeight: "600" },

  // Modal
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
  modalCloseText: { fontSize: 16, fontWeight: "900", color: "#111827" },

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

  hint: { marginTop: 8, fontSize: 12, color: "#6B7280" },
  hintStrong: { fontWeight: "900", color: "#111827" },

  // Form top row
  formTopRow: {
    flexDirection: "row",
    gap: 24, // space between image col + right col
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
  image: { width: "100%", height: "100%" },
  imagePlaceholderText: { fontSize: 12, fontWeight: "900", color: "#6B7280" },

  uploadBtnFull: {
    marginTop: 10,
    height: 44,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadBtnText: { color: "white", fontWeight: "800", fontSize: 14 },

  rightCol: {
    flex: 1,
    minWidth: 0,
  },

  // Category picker (below top row)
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
  modalArrow: { fontSize: 20, fontWeight: "900", color: "#111827" },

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

  // Tags
  chipWrap: {
    marginTop: 8,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F9FAFB",
  },
  emptyChipText: { fontSize: 12, color: "#6B7280", fontWeight: "800" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipText: { fontSize: 13, fontWeight: "900", color: "#111827" },
  chipXBtn: {
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  chipX: { fontSize: 12, fontWeight: "900", color: "#111827" },

  addTagRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addTagLabel: { width: 50, fontSize: 13, fontWeight: "900", color: "#374151" },
  addTagPicker: { flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 10 },
  addTagBtn: {
    backgroundColor: C.brand,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  addTagBtnText: { color: "white", fontWeight: "900", fontSize: 12 },
  addTagEmpty: { fontSize: 12, color: "#6B7280", fontWeight: "800" },

  modalActions: { flexDirection: "row", gap: 10, marginTop: 16 },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: { fontWeight: "900", color: "#111827" },
  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSaveText: { fontWeight: "900", color: "white" },

  modalDeleteBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  modalDeleteText: { fontWeight: "900", color: "white" },
  });

