import React, { useMemo, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Pressable,
    FlatList,
    TextInput,
    Modal,
    Switch,
    Platform,
    KeyboardAvoidingView,
    ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useAllOptionGroups, useAllOptions } from "@/queries/items";
import { MenuItemOption, MenuItemOptionGroup, MenuItemOptionGroupPost, MenuItemOptionGroupPut } from "@/Interfaces/intefaces";
import { createMenuOptionGroup, updateMenuOptionGroup } from "@/util/Settings/menuCustomization";
import { useCreateItem } from "@/hooks/Settings/useCreateItem";
import { useUpdateItem } from "@/hooks/Settings/useUpdateItem";
import { useDeleteItem } from "@/hooks/Settings/useDeleteItem";

type OptionGroup = {
    id: number;
    name: string;
    required: boolean;
    multiple: boolean;
    optionIds: number[];
};

type MenuOptionLite = { id: number; name: string; priceDelta: number };

export default function OptionGroupsScreen() {
    const C = useTheme();
    const styles = useMemo(() => createStyles(C), [C]);
    const { optionGroups } = useAllOptionGroups()
    const { options } = useAllOptions()
    const router = useRouter();

    const [query, setQuery] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGroupId, setEditingGroupId] = useState<number | null>(null);
    const [originalGroup, setOriginalGroup] = useState<MenuItemOptionGroup>()
    const [response, setResponse] = useState<MenuItemOptionGroup>()
    const [error, setError] = useState<string>()

    const [draftName, setDraftName] = useState("");
    const [draftRequired, setDraftRequired] = useState(false);
    const [draftMultiple, setDraftMultiple] = useState(false);
    const [draftOptions, setDraftOptions] = useState<MenuItemOption[]>()
    const [optionSearch, setOptionSearch] = useState("")

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return optionGroups;
        return optionGroups.filter((g) => g.name.toLowerCase().includes(q));
    }, [optionGroups, query]);

    const availableOptions = useMemo(() => {
        const q = optionSearch.trim().toLowerCase();
        return options
            .filter((o) => !draftOptions?.some(option => option.id === o.id))
            .filter((o) => (q ? o.name.toLowerCase().includes(q) : true));
    }, [options, draftOptions, optionSearch]);

    const openCreateModal = () => {
        setEditingGroupId(null);
        setDraftName("");
        setDraftRequired(false);
        setDraftMultiple(false);
        setDraftOptions([]);
        setOptionSearch("");
        setIsModalOpen(true);
    };

    const openEditModal = (g: MenuItemOptionGroup) => {
        setEditingGroupId(g.id);
        setDraftName(g.name);
        setDraftRequired(g.required);
        setDraftMultiple(g.multiple);
        setDraftOptions(g.options);
        setOriginalGroup(g)
        setOptionSearch("");
        setIsModalOpen(true);
    };

    const closeModal = () => setIsModalOpen(false);

    const { mutateAsync: useCreateItemMutation } = useCreateItem<MenuItemOptionGroupPost, MenuItemOptionGroup>(
        (response: MenuItemOptionGroup) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )
    const { mutateAsync: useUpdateItemMutation } = useUpdateItem<MenuItemOptionGroupPut, MenuItemOptionGroup>(
        (response: MenuItemOptionGroup) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )
    const { mutateAsync: useDeleteItemMutation } = useDeleteItem<number, MenuItemOptionGroup>(
        (response: MenuItemOptionGroup) => {
            setError('')
            setResponse(response)
        },
        (error) => {
            setError(error.message)
        }
    )

    const onSave = async () => {
        // UI-only for now
        const name = draftName.trim();
        if (!name) return;

        if (editingGroupId == null) {
            const payload: MenuItemOptionGroupPost = createMenuOptionGroup({
                id: -1,
                name: name,
                menuItems: [],
                multiple: draftMultiple,
                required: draftRequired,
                options: draftOptions
            })
            const retObj = await useCreateItemMutation({route:'subgroup',item:payload, qKey:['OptionGroups']})
        } else {
            if (originalGroup) {
                const payload: MenuItemOptionGroupPut = updateMenuOptionGroup({
                    oldItem: originalGroup, newItem: {
                        id: originalGroup.id,
                        name: name,
                        menuItems: undefined,
                        multiple: draftMultiple,
                        required: draftRequired,
                        options: draftOptions
                    }
                })
                const retObj = await useUpdateItemMutation({route:'subgroup',item:payload, qKey:['OptionGroups']})
            }

        }

        closeModal();
    };


    const badgeText = (g: MenuItemOptionGroup) => {
        const parts = [];
        parts.push(`${g.options?.length} options`);
        parts.push(g.required ? "Required" : "Optional");
        parts.push(g.multiple ? "Multiple" : "Single");
        return parts.join(" • ");
    };

    const formatDelta = (n: number) => {
        if (n === 0) return "+$0.00";
        const sign = n > 0 ? "+" : "-";
        const abs = Math.abs(n);
        return `${sign}$${abs.toFixed(2)}`;
    };

    const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
    const [optionsQuery, setOptionsQuery] = useState("");

    const openOptionsModal = () => setIsOptionsModalOpen(true);
    const closeOptionsModal = () => setIsOptionsModalOpen(false);

    const onToggleOption = (opt: MenuItemOption) => {
        setDraftOptions((prev) => {
            if (!prev) return prev;

            const exists = prev.some(option => option.id === opt.id);

            return exists
                ? prev.filter(option => option.id !== opt.id)
                : [...prev, opt];
        });
    };

    const selectedCount = draftOptions ? draftOptions.length : 0

    const optionsFiltered = useMemo(() => {
        const q = optionsQuery.trim().toLowerCase();
        if (!q) return options;
        return options.filter((o) => o.name.toLowerCase().includes(q));
    }, [options, optionsQuery]);

    return (
        <View style={styles.screen}>
            <View style={styles.headerRow}>
                <View style={styles.Header}>
                    <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
                        <Text style={styles.backIcon}>‹</Text>
                    </Pressable>

                    <Text style={styles.title}>Option Groups</Text>
                </View>

                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search option groups..."
                    placeholderTextColor="#6B7280"
                    style={styles.search}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                />

                <Pressable style={styles.createBtn} onPress={openCreateModal}>
                    <Text style={styles.createBtnText}>Create New Option Group</Text>
                </Pressable>
            </View>

            <FlatList
                data={filtered}
                keyExtractor={(g) => String(g.id)}
                contentContainerStyle={{ paddingTop: 12, paddingBottom: 24 }}
                ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                renderItem={({ item }) => (
                    <Pressable style={styles.row} onPress={() => openEditModal(item)}>
                        <View>
                            <Text style={styles.rowTitle}>{item.name}</Text>
                            <Text style={styles.rowSub}>{badgeText(item)}</Text>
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
                            <Text style={styles.modalTitle}>
                                {editingGroupId == null ? "Create Option Group" : "Edit Option Group"}
                            </Text>

                            <Pressable onPress={closeModal} style={styles.modalCloseBtn} hitSlop={10}>
                                <Text style={styles.modalCloseText}>✕</Text>
                            </Pressable>
                        </View>

                        <Text style={styles.modalLabel}>Group Name</Text>
                        <TextInput
                            value={draftName}
                            onChangeText={setDraftName}
                            placeholder="e.g. Toppings"
                            placeholderTextColor="#6B7280"
                            style={styles.modalInput}
                            autoCapitalize="words"
                            autoCorrect={false}
                            returnKeyType="done"
                        />

                        <View style={styles.toggleRow}>
                            <View style={styles.toggleItem}>
                                <View style={styles.toggleTextCol}>
                                    <Text style={styles.toggleTitle}>Required</Text>
                                    <Text style={styles.toggleSub}>
                                        If enabled, cashier must pick at least one option.
                                    </Text>
                                </View>
                                <Switch value={draftRequired} onValueChange={setDraftRequired} />
                            </View>

                            <View style={styles.toggleItem}>
                                <View style={styles.toggleTextCol}>
                                    <Text style={styles.toggleTitle}>Multiple</Text>
                                    <Text style={styles.toggleSub}>Can select more than one option.</Text>
                                </View>
                                <Switch value={draftMultiple} onValueChange={setDraftMultiple} />
                            </View>
                        </View>

                        {/* Options assigned to this group (Categories-style selector) */}
                        <Text style={[styles.modalLabel, { marginTop: 14 }]}>Options in this Group</Text>

                        <View style={styles.itemsSummaryRow}>
                            <View>
                                <Text style={styles.itemsSummaryTitle}>{selectedCount} selected</Text>
                                <Text style={styles.itemsSummarySub}>Manage options in a list.</Text>
                            </View>

                            <Pressable style={styles.manageBtn} onPress={openOptionsModal}>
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

                        {editingGroupId != null && (
                            <Pressable
                                style={styles.modalDeleteBtn}
                                onPress={async () => {
                                    await useDeleteItemMutation({route: "/subgroup", id: editingGroupId, qKey: ['OptionGroups']})
                                    closeModal()
                                }}
                            >
                                <Text style={styles.modalDeleteText}>Delete Option Group</Text>
                            </Pressable>
                        )}

                        {/* Selector Modal (like Categories tab) */}
                        <Modal
                            visible={isOptionsModalOpen}
                            transparent
                            animationType="fade"
                            onRequestClose={closeOptionsModal}
                        >
                            <KeyboardAvoidingView
                                style={styles.modalOverlay}
                                behavior={Platform.OS === "ios" ? "padding" : "height"}
                                keyboardVerticalOffset={80}
                            >
                                <Pressable style={StyleSheet.absoluteFill} onPress={closeOptionsModal} />

                                <View style={styles.modalCard}>
                                    <View style={styles.modalHeader}>
                                        <Text style={styles.modalTitle}>Manage Options</Text>

                                        <Pressable onPress={closeOptionsModal} style={styles.modalCloseBtn} hitSlop={10}>
                                            <Text style={styles.modalCloseText}>✕</Text>
                                        </Pressable>
                                    </View>

                                    <Text style={styles.modalLabel}>Search</Text>
                                    <TextInput
                                        value={optionsQuery}
                                        onChangeText={setOptionsQuery}
                                        placeholder="Search options..."
                                        placeholderTextColor="#6B7280"
                                        style={styles.modalInput}
                                        autoCorrect={false}
                                        autoCapitalize="none"
                                        returnKeyType="search"
                                        clearButtonMode="while-editing"
                                    />

                                    <View style={{ height: 12 }} />

                                    <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 6 }}>
                                        {optionsFiltered.map((o) => {
                                            const checked = draftOptions?.some(option => option.id === o.id);
                                            return (
                                                <Pressable
                                                    key={o.id}
                                                    onPress={() => onToggleOption(o)}
                                                    style={[
                                                        styles.row,
                                                        {
                                                            paddingVertical: 12,
                                                            paddingHorizontal: 14,
                                                            flexDirection: "row",
                                                            alignItems: "center",
                                                            gap: 12,
                                                        },
                                                    ]}
                                                >
                                                    <View
                                                        style={{
                                                            width: 26,
                                                            height: 26,
                                                            borderRadius: 8,
                                                            backgroundColor: checked ? C.brand : "#E5E7EB",
                                                            alignItems: "center",
                                                            justifyContent: "center",
                                                        }}
                                                    >
                                                        {checked ? <Text style={{ color: "white", fontWeight: "900" }}>✓</Text> : null}
                                                    </View>

                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.rowTitle}>
                                                            {o.name}{" "}
                                                            <Text style={{ color: "#6B7280", fontSize: 13 }}>
                                                                ({formatDelta(o.priceDelta)})
                                                            </Text>
                                                        </Text>
                                                    </View>
                                                </Pressable>
                                            );
                                        })}
                                    </ScrollView>

                                    <View style={styles.modalActions}>
                                        <Pressable style={styles.modalCancelBtn} onPress={closeOptionsModal}>
                                            <Text style={styles.modalCancelText}>Done</Text>
                                        </Pressable>

                                        <Pressable style={styles.modalSaveBtn} onPress={() => setDraftOptions([])}>
                                            <Text style={styles.modalSaveText}>Clear</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            </KeyboardAvoidingView>
                        </Modal>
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

    // Modal Styles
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
        marginTop: 10,
    },

    modalInput: {
        height: 50,
        borderRadius: 10,
        paddingHorizontal: 12,
        backgroundColor: "#e4e4e4",
        color: "#111827",
        fontSize: 16,
    },

    // ✅ Updated: keep your same look, but support two toggles in one row cleanly
    toggleRow: {
        marginTop: 14,
        flexDirection: "row",
        alignItems: "stretch",
        justifyContent: "space-between",
        gap: 14,
    },
    toggleItem: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        backgroundColor: "#FFF",
    },
    toggleTextCol: { flex: 1, paddingRight: 10 },
    toggleTitle: { fontSize: 14, fontWeight: "800", color: "#111827" },
    toggleSub: { marginTop: 4, fontSize: 12, color: "#6B7280" },

    // Categories-style selector summary row
    itemsSummaryRow: {
        marginTop: 8,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: 12,
        borderRadius: 12,
        backgroundColor: "#F9FAFB",
    },
    itemsSummaryTitle: { fontSize: 16, fontWeight: "900", color: "#111827" },
    itemsSummarySub: { marginTop: 4, fontSize: 12, color: "#6B7280", fontWeight: "800" },
    manageBtn: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: C.brand,
    },
    manageBtnText: { color: "white", fontWeight: "800" },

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

