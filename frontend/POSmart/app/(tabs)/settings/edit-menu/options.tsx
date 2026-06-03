import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useAllOptionGroups, useAllOptions } from "@/queries/items";
import { MenuItemOption, MenuItemOptionGroup, MenuItemOptionPost, MenuItemOptionPut } from "@/Interfaces/intefaces";
import { createMenuOption, updateMenuOption } from "@/util/Settings/menuCustomization";
import { useDeleteItem } from "@/hooks/Settings/useDeleteItem";
import { useUpdateItem } from "@/hooks/Settings/useUpdateItem";
import { useCreateItem } from "@/hooks/Settings/useCreateItem";
// List filter IDs:
//  0  => All
// -1  => Unassigned only
// >0  => specific groupId
type ListFilterId = number;

export default function OptionsScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  let { optionGroups: optGroups } = useAllOptionGroups()
  const { options } = useAllOptions()

  console.log(options)
  const optionGroups = optGroups.filter(g => Array.isArray(g.options) && g.options.length > 0)

  const router = useRouter();

  const [query, setQuery] = useState("");

  // CHANGE: default list is "All"
  const [selectedFilterId, setSelectedFilterId] = useState<ListFilterId>(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOptionId, setEditingOptionId] = useState<number | null>(null);
  const [originalOption, setOriginalOption] = useState<MenuItemOption>()
  const [optionGroup, setOptionGroup] = useState<MenuItemOptionGroup[]>()
  const [response, setResponse] = useState<MenuItemOption>()
  const [error, setError] = useState<string>()

  const [draftName, setDraftName] = useState("");
  const [draftPriceDeltaText, setDraftPriceDeltaText] = useState("0");


  const { mutateAsync: useCreateItemMutation } = useCreateItem<MenuItemOptionPost, MenuItemOption>(
    (response: MenuItemOption) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )
  const { mutateAsync: useUpdateItemMutation } = useUpdateItem<MenuItemOptionPut, MenuItemOption>(
    (response: MenuItemOption) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )
  const { mutateAsync: useDeleteItemMutation } = useDeleteItem<number, MenuItemOption>(
    (response: MenuItemOption) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )


  // Modal assignment:
  // 0 => Unassigned (optional)
  // >0 => groupId
  const [draftGroupId, setDraftGroupId] = useState<number>(0);

  // List filter choices: All, Unassigned, then each group
  const listFilters = useMemo(() => {
    return [
      { id: 0, name: "All" },
      { id: -1, name: "Unassigned" },
      ...optionGroups.map((g) => ({ id: g.id, name: g.name })),
    ];
  }, [optionGroups, options]);

  const selectedFilter = useMemo(() => {
    return listFilters.find((f) => f.id === selectedFilterId) ?? listFilters[0];
  }, [listFilters, selectedFilterId]);

  const groupNameById = useMemo(() => {
    const m = new Map<number, string>();
    for (const g of optionGroups) m.set(g.id, g.name);
    return m;
  }, [optionGroups, options]);

  const baseList = useMemo(() => {
    if (selectedFilterId === 0) return options; // All

    if (selectedFilterId === -1) {
      return options.filter(o => !o.optionGroup || o.optionGroup.length === 0);
    }

    // Filter by selected group ID
    return options.filter(
      o => o.optionGroup?.[0]?.id === selectedFilterId
    );
  }, [options, selectedFilterId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseList;
    return baseList?.filter((o) => o.name.toLowerCase().includes(q));
  }, [baseList, query]);

  const formatPriceDelta = (n: number) => {
    if (n === 0) return "+$0.00";
    const sign = n > 0 ? "+" : "-";
    const abs = Math.abs(n);
    return `${sign}$${abs.toFixed(2)}`;
  };

  const parsePriceDelta = (text: string) => {
    const cleaned = text.trim();
    const n = Number(cleaned);
    if (Number.isNaN(n)) return null;
    return n;
  };

  // Modal group list includes an "Unassigned" option at id 0
  const modalGroups = useMemo<MenuItemOptionGroup[]>(
    () => [{
      id: 0, name: "Unassigned",
      multiple: false,
      required: false
    }, ...optionGroups],
    [optionGroups, options]
  );

  const selectedDraftGroup = useMemo(() => {
    return modalGroups.find((g) => g.id === draftGroupId) ?? modalGroups[0];
  }, [modalGroups, draftGroupId]);

  const openCreateModal = () => {
    setEditingOptionId(null);
    setDraftName("");
    setDraftPriceDeltaText("0");

    // If user is currently filtering a specific group (>0), default new option into that group.
    // Otherwise (All/Unassigned), default to Unassigned (0).
    setDraftGroupId(selectedFilterId > 0 ? selectedFilterId : 0);

    setIsModalOpen(true);
  };

  const openEditModal = (opt: MenuItemOption) => {
    setEditingOptionId(opt.id);
    setDraftName(opt.name);
    setDraftPriceDeltaText(String(opt.priceDelta));

    const groupId =
      opt.optionGroup && opt.optionGroup.length > 0
        ? opt.optionGroup[0].id
        : 0;
    console.log(opt)
    setOriginalOption(opt)
    setDraftGroupId(groupId);
    setIsModalOpen(true);
  };

  const closeModal = () => setIsModalOpen(false);

  const onSave = async () => {
    const name = draftName.trim();
    if (!name) return;

    const parsed = parsePriceDelta(draftPriceDeltaText);
    console.log(parsed)
    if (parsed == null) return;

    const groupIdToSend = draftGroupId === 0 ? null : draftGroupId;

    if (editingOptionId == null) {
      const payload: MenuItemOptionPost = createMenuOption({
        id: -1,
        name: name,
        priceDelta: parsed,
        optionGroup: optionGroup
      })
      const retObj = await useCreateItemMutation({ route: 'subitem', item: payload, qKey: ['Options'] })

      console.log("Create Option:", retObj);
    } else {
      if (originalOption) {
        const payload: MenuItemOptionPut = updateMenuOption({
          oldItem: originalOption, newItem: {
            id: originalOption.id,
            priceDelta: parsed,
            name: name,
            optionGroup: optionGroup
          }
        })
        const retObj = await useUpdateItemMutation({ route: 'subitem', item: payload, qKey: ['Options'] })

        console.log("Update Option:", retObj);
      }

    }

    closeModal();
  };

  const cycleFilter = (dir: 1 | -1) => {
    const idx = listFilters.findIndex((f) => f.id === selectedFilterId);
    const next = (idx + dir + listFilters.length) % listFilters.length;
    setSelectedFilterId(listFilters[next].id);
  };

  const cycleModalGroup = (dir: 1 | -1) => {
    const idx = modalGroups.findIndex((g) => g.id === draftGroupId);
    const next = (idx + dir + modalGroups.length) % modalGroups.length;
    if (modalGroups[next].id == 0)
      setOptionGroup(undefined)
    else
      setOptionGroup([modalGroups[next]])
    setDraftGroupId(modalGroups[next].id);
  };

  const priceDeltaValid = useMemo(() => parsePriceDelta(draftPriceDeltaText) != null, [draftPriceDeltaText]);

  const renderGroupLabel = (groupId: number | null) => {
    if (groupId == null) return "Unassigned";
    return groupNameById.get(groupId) ?? `Group #${groupId}`;
  };

  return (
    <View style={styles.screen}>
      <View style={styles.headerRow}>
        <View style={styles.Header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
            <Text style={styles.backIcon}>‹</Text>
          </Pressable>

          <Text style={styles.title}>Options</Text>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search options..."
          placeholderTextColor="#6B7280"
          style={styles.search}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />

        <Pressable style={styles.createBtn} onPress={openCreateModal}>
          <Text style={styles.createBtnText}>Create New Option</Text>
        </Pressable>
      </View>

      {/* CHANGE: Filter selector now includes "All" + "Unassigned" + groups */}
      <View style={styles.groupSelectorRow}>
        <Text style={styles.groupLabel}>View</Text>

        <View style={styles.groupPicker}>
          <Pressable style={styles.groupArrowBtn} onPress={() => cycleFilter(-1)} hitSlop={10}>
            <Text style={styles.groupArrow}>‹</Text>
          </Pressable>

          <Text style={styles.groupName}>{selectedFilter?.name ?? "—"}</Text>

          <Pressable style={styles.groupArrowBtn} onPress={() => cycleFilter(1)} hitSlop={10}>
            <Text style={styles.groupArrow}>›</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => openEditModal(item)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{item.name}</Text>

              {/* CHANGE: show which group it belongs to */}
              <Text style={styles.rowSub}>
                Group: {renderGroupLabel(item.id)} • Price Delta: {formatPriceDelta(item.priceDelta)}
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
          keyboardVerticalOffset={80}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />

          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingOptionId == null ? "Create Option" : "Edit Option"}</Text>

              <Pressable onPress={closeModal} style={styles.modalCloseBtn} hitSlop={10}>
                <Text style={styles.modalCloseText}>✕</Text>
              </Pressable>
            </View>

            {/* Assign to group HERE */}
            <Text style={styles.modalLabel}>Option Group (optional)</Text>
            <View style={styles.groupPickerModal}>
              <Pressable style={styles.groupArrowBtn} onPress={() => cycleModalGroup(-1)} hitSlop={10}>
                <Text style={styles.groupArrow}>‹</Text>
              </Pressable>

              <Text style={styles.groupNameModal}>{selectedDraftGroup?.name ?? "—"}</Text>

              <Pressable style={styles.groupArrowBtn} onPress={() => cycleModalGroup(1)} hitSlop={10}>
                <Text style={styles.groupArrow}>›</Text>
              </Pressable>
            </View>

            <Text style={[styles.hint, { marginTop: 8 }]}>
              Choose <Text style={styles.hintStrong}>Unassigned</Text> if you want to attach it later.
            </Text>

            <Text style={[styles.modalLabel, { marginTop: 12 }]}>Option Name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="e.g. Oat Milk"
              placeholderTextColor="#6B7280"
              style={styles.modalInput}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
            />

            <Text style={[styles.modalLabel, { marginTop: 12 }]}>Price Delta</Text>
            <TextInput
              value={draftPriceDeltaText}
              onChangeText={setDraftPriceDeltaText}
              placeholder="0"
              placeholderTextColor="#6B7280"
              style={styles.modalInput}
              keyboardType="decimal-pad"
              returnKeyType="done"
            />

            <Text style={styles.hint}>
              Use a number like <Text style={styles.hintStrong}>0</Text>, <Text style={styles.hintStrong}>1.25</Text>, or{" "}
              <Text style={styles.hintStrong}>-0.50</Text>.
            </Text>

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={closeModal}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.modalSaveBtn, (!draftName.trim() || !priceDeltaValid) && { opacity: 0.5 }]}
                onPress={onSave}
                disabled={!draftName.trim() || !priceDeltaValid}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>

            {editingOptionId != null && (
              <Pressable style={styles.modalDeleteBtn} onPress={async () => {
                await useDeleteItemMutation({ route: "/subitem", id: editingOptionId, qKey: ['Options'] })
                closeModal()
              }}>
                <Text style={styles.modalDeleteText}>Delete Option</Text>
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

  groupSelectorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 6,
  },
  groupLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: "#111827",
    width: 110,
  },
  groupPicker: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  groupArrowBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  groupArrow: { fontSize: 22, fontWeight: "800", color: "#111827" },
  groupName: { fontSize: 16, fontWeight: "800", color: "#111827" },

  groupPickerModal: {
    height: 44,
    borderRadius: 12,
    backgroundColor: "#E5E7EB",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  groupNameModal: { fontSize: 14, fontWeight: "900", color: "#111827" },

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

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.25)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: 520,
    borderRadius: 18,
    backgroundColor: "white",
    padding: 18,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F3F4F6",
  },
  modalCloseText: { fontSize: 16, fontWeight: "800", color: "#111827" },

  modalLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#374151",
    marginBottom: 8,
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
  modalCancelText: { fontWeight: "800", color: "#111827" },

  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: C.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSaveText: { fontWeight: "800", color: "white" },

  modalDeleteBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
  },
  modalDeleteText: { fontWeight: "800", color: "white" },
  });

