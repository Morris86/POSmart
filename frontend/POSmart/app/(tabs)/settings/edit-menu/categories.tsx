import React, { useMemo, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    FlatList,
    TextInput,
    Modal,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useAllCategories, useAllItems } from "@/queries/items";
import { MenuCategory, MenuCategoryPOST, MenuCategoryPUT, MenuItem } from "@/Interfaces/intefaces";
import { createMenuCategory, updateMenuCategory } from "@/util/Settings/menuCustomization";
import { useCreateItem } from "@/hooks/Settings/useCreateItem";
import { useUpdateItem } from "@/hooks/Settings/useUpdateItem";
import { useDeleteItem } from "@/hooks/Settings/useDeleteItem";

export default function CategoriesScreen() {
    const C = useTheme();
    const styles = useMemo(() => createStyles(C), [C]);
    const { items } = useAllItems()
    const { categories } = useAllCategories()

    const router = useRouter();

    const [query, setQuery] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
    const [originalCategory, setOriginalCategory] = useState<MenuCategory>()
    const [draftItem, setDraftItem] = useState<MenuItem[]>()
    const [response, setResponse] = useState<MenuCategory>()
    const [error, setError] = useState("")

    const [isItemsModalOpen, setIsItemsModalOpen] = useState(false);
    const [itemsQuery, setItemsQuery] = useState("");

    // Draft fields
    const [draftName, setDraftName] = useState("");



    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return categories;
        return categories.filter((c) => c.name.toLowerCase().includes(q));
    }, [categories, query]);

    const openCreateModal = () => {
        setEditingCategoryId(null);
        setDraftName("");
        setDraftItem([]);
        setItemsQuery("");
        setIsModalOpen(true);
    };

    const openEditModal = (cat: MenuCategory) => {
        setEditingCategoryId(cat.id);
        setOriginalCategory(cat)
        setDraftName(cat.name);
        setDraftItem(cat.menuItems);
        setItemsQuery("");
        setIsModalOpen(true);
    };

    const closeModal = () => setIsModalOpen(false);

    const openItemsModal = () => setIsItemsModalOpen(true);
    const closeItemsModal = () => setIsItemsModalOpen(false);

    const onToggleItem = (item: MenuItem) => {
        setDraftItem((prev) => {
            if (!prev) return prev;

            const exists = prev.some(menuItem => item.id === menuItem.id);

            return exists
                ? prev.filter(menuItem => item.id !== menuItem.id)
                : [...prev, item];
        });
    };


    const selectedCount = draftItem ? draftItem.length : 0

    const itemsFiltered = useMemo(() => {
        const q = itemsQuery.trim().toLowerCase();
        if (!q) return items;
        return items.filter((it) => it.name.toLowerCase().includes(q));
    }, [items, itemsQuery]);

    const { mutateAsync: useCreateItemMutation } = useCreateItem<MenuCategoryPOST, MenuCategory>(
        (response: MenuCategory) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )
    const { mutateAsync: useUpdateItemMutation } = useUpdateItem<MenuCategoryPUT, MenuCategory>(
        (response: MenuCategory) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )
    const { mutateAsync: useDeleteItemMutation } = useDeleteItem<number, MenuCategory>(
        (response: MenuCategory) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )


    const onSave = async () => {
        // UI-only for now
        if (!draftName.trim()) return;
        const name = draftName.trim()
        if (editingCategoryId == null) {
            const payload: MenuCategoryPOST = createMenuCategory({
                id: -1,
                name: name,
                menuItems: draftItem,
            })
            const retObj = await useCreateItemMutation({ route: 'navitem', item: payload, qKey: ['Categories'] })
        } else {
            if (originalCategory) {
                const payload: MenuCategoryPUT = updateMenuCategory({
                    oldItem: originalCategory, newItem: {
                        name: name,
                        id: editingCategoryId,
                        menuItems: draftItem,
                    }
                })
                const retObj = await useUpdateItemMutation({ route: "navitem", item: payload, qKey: ['Categories'] })
            }
        }

        closeModal();
    };

    return (
        <View style={styles.screen}>
            <View style={styles.headerRow}>
                <View style={styles.Header}>
                    <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
                        <Text style={styles.backIcon}>‹</Text>
                    </Pressable>

                    <Text style={styles.title}>Categories</Text>
                </View>

                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search categories..."
                    placeholderTextColor="#6B7280"
                    style={styles.search}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                />

                <Pressable style={styles.createBtn} onPress={openCreateModal}>
                    <Text style={styles.createBtnText}>Create New Category</Text>
                </Pressable>
            </View>

            <FlatList
                data={filtered}
                keyExtractor={(c) => String(c.id)}
                contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
                ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                renderItem={({ item }) => (
                    <Pressable style={styles.row} onPress={() => openEditModal(item)}>
                        <View>
                            <Text style={styles.rowTitle}>{item.name}</Text>
                            <Text style={styles.rowSub}>{item.menuItems ? item.menuItems.length : 0} items</Text>
                        </View>

                        <Text style={styles.chev}>›</Text>
                    </Pressable>
                )}
            />

            {/* Category Modal */}
            <Modal visible={isModalOpen} transparent animationType="fade" onRequestClose={closeModal} supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}>
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    keyboardVerticalOffset={20}
                >
                    <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />

                    <View style={styles.modalCard}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>
                                {editingCategoryId == null ? "Create Category" : "Edit Category"}
                            </Text>

                            <Pressable onPress={closeModal} style={styles.modalCloseBtn} hitSlop={10}>
                                <Text style={styles.modalCloseText}>✕</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.modalLabel}>Category Name</Text>
                        <TextInput
                            value={draftName}
                            onChangeText={setDraftName}
                            placeholder="e.g. Appetizers"
                            placeholderTextColor="#6B7280"
                            style={styles.modalInput}
                            autoCapitalize="words"
                            autoCorrect={false}
                            returnKeyType="done"
                        />

                        {/* REPLACEMENT: no chips, just a summary + manage button */}
                        <Text style={[styles.modalLabel, { marginTop: 14 }]}>Items</Text>

                        <View style={styles.itemsSummaryRow}>
                            <View>
                                <Text style={styles.itemsSummaryTitle}>{selectedCount} selected</Text>
                                <Text style={styles.itemsSummarySub}>Manage items in a list.</Text>
                            </View>

                            <Pressable style={styles.manageBtn} onPress={openItemsModal}>
                                <Text style={styles.manageBtnText}>Manage</Text>
                            </Pressable>
                        </View>

                        <View style={styles.modalActions}>
                            <Pressable style={styles.modalCancelBtn} onPress={closeModal}>
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </Pressable>

                            <Pressable
                                style={[styles.modalSaveBtn, !draftName.trim() && { opacity: 0.5 }]}
                                onPress={onSave}
                                disabled={!draftName.trim()}
                            >
                                <Text style={styles.modalSaveText}>Save</Text>
                            </Pressable>
                        </View>

                        {editingCategoryId != null && (
                            <Pressable
                                style={styles.modalDeleteBtn}
                                onPress={async () => {
                                    await useDeleteItemMutation({ route: "/navitem", id: editingCategoryId, qKey: ['Categories'] })
                                    closeModal()
                                }}
                            >
                                <Text style={styles.modalDeleteText}>Delete Category</Text>
                            </Pressable>
                        )}
                    </View>

                    {/* Items Sub-Modal */}
                    <Modal
                        visible={isItemsModalOpen}
                        transparent
                        animationType="fade"
                        onRequestClose={closeItemsModal}
                    >
                        <KeyboardAvoidingView
                            style={styles.modalOverlay}
                            behavior={Platform.OS === "ios" ? "padding" : "height"}
                            keyboardVerticalOffset={80}
                        >
                            <Pressable style={StyleSheet.absoluteFill} onPress={closeItemsModal} />

                            <View style={styles.itemsModalCard}>
                                <View style={styles.modalHeader}>
                                    <Text style={styles.modalTitle}>Manage Items</Text>

                                    <Pressable onPress={closeItemsModal} style={styles.modalCloseBtn} hitSlop={10}>
                                        <Text style={styles.modalCloseText}>✕</Text>
                                    </Pressable>
                                </View>

                                <TextInput
                                    value={itemsQuery}
                                    onChangeText={setItemsQuery}
                                    placeholder="Search items..."
                                    placeholderTextColor="#6B7280"
                                    style={styles.itemsSearch}
                                    autoCorrect={false}
                                    autoCapitalize="none"
                                    returnKeyType="search"
                                    clearButtonMode="while-editing"
                                />

                                <View style={styles.itemsMetaRow}>
                                    <Text style={styles.itemsMetaText}>
                                        Showing {itemsFiltered.length} • Selected {selectedCount}
                                    </Text>

                                    <Pressable
                                        style={styles.quickActionBtn}
                                        onPress={() => setDraftItem([])}
                                    >
                                        <Text style={styles.quickActionText}>Clear</Text>
                                    </Pressable>
                                </View>

                                <ScrollView style={styles.itemsList} contentContainerStyle={{ paddingBottom: 14 }}>
                                    {itemsFiltered.map((it) => {
                                        const checked = draftItem?.some(item => item.id === it.id);
                                        return (
                                            <Pressable key={it.id} style={styles.itemRow} onPress={() => onToggleItem(it)}>
                                                <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                                                    {checked ? <Text style={styles.checkboxTick}>✓</Text> : null}
                                                </View>

                                                <Text style={styles.itemRowText}>{it.name}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </ScrollView>

                                <View style={styles.itemsModalActions}>
                                    <Pressable style={styles.modalCancelBtn} onPress={closeItemsModal}>
                                        <Text style={styles.modalCancelText}>Done</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </KeyboardAvoidingView>
                    </Modal>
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

    row: {
        backgroundColor: "#F9FAFB",
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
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
        width: 680,
        borderRadius: 18,
        backgroundColor: "white",
        padding: 18,
    },

    itemsModalCard: {
        width: 720,
        height: 620,
        borderRadius: 18,
        backgroundColor: "white",
        padding: 18,
    },

    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 14,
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

    itemsSummaryRow: {
        marginTop: 6,
        borderRadius: 12,
        backgroundColor: "#F9FAFB",
        padding: 12,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
    },
    itemsSummaryTitle: { fontSize: 16, fontWeight: "900", color: "#111827" },
    itemsSummarySub: { marginTop: 4, fontSize: 12, color: "#6B7280" },

    manageBtn: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: C.brand,
    },
    manageBtnText: { color: "white", fontWeight: "800" },

    itemsSearch: {
        height: 46,
        borderRadius: 10,
        paddingHorizontal: 12,
        backgroundColor: "#e4e4e4",
        color: "#111827",
        fontSize: 14,
    },

    itemsMetaRow: {
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    itemsMetaText: { fontSize: 12, color: "#6B7280", fontWeight: "800" },
    quickActionBtn: {
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: "#E5E7EB",
    },
    quickActionText: { fontSize: 12, fontWeight: "900", color: "#111827" },

    itemsList: {
        marginTop: 10,
        borderRadius: 12,
        backgroundColor: "#F9FAFB",
        padding: 12,
    },

    itemRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: "#E5E7EB",
    },
    itemRowText: { fontSize: 14, fontWeight: "800", color: "#111827" },

    checkbox: {
        width: 26,
        height: 26,
        borderRadius: 8,
        backgroundColor: "#E5E7EB",
        alignItems: "center",
        justifyContent: "center",
    },
    checkboxChecked: {
        backgroundColor: C.brand,
    },
    checkboxTick: { color: "white", fontWeight: "900" },

    modalActions: {
        flexDirection: "row",
        gap: 10,
        marginTop: 16,
    },
    itemsModalActions: {
        marginTop: 12,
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

