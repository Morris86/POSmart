import React, { act, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  TextInput,
} from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useOrder } from "@/context/orderContext";
import { MenuItem, Order, OrderItem, OrderPOST, OrderPUT, Table } from "@/Interfaces/intefaces";
import { Feather } from "@expo/vector-icons";
import { useUpdateOrder } from "@/hooks/Ordering/useUpdateOrder";
import { useAllTables } from "@/hooks/Tables/useAllTables";
import { TableLayoutNode } from "@/Interfaces/tables";

type props = {
  items: MenuItem[];
  editOrderItem: OrderItem | undefined;
  setEditOrderItem: (isEditing: OrderItem | undefined) => void;
  setVisible: (isVisible: boolean) => void;
  setItem: (item: MenuItem | null) => void;
  onCreateOrder: () => Promise<void>;
  isCreatingOrder: boolean;
  onHoldOrder: () => Promise<void>;
  onProceed: () => Promise<void>;
  setTable: (table: Table | undefined) => void;
  table: Table | undefined,
  isActionLoading: boolean;
  onOpenNoteModal: (item: OrderItem) => void;
}

export default function OrderPanel({
  setEditOrderItem,
  setVisible,
  setItem,
  items,
  editOrderItem,
  onCreateOrder,
  isCreatingOrder,
  onHoldOrder,
  onProceed,
  setTable,
  table,
  isActionLoading,
  onOpenNoteModal,
}: props) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const {
    activeOrder,
    deleteOrder,
    removeOrderItem,
    updateOrderItem,
    orders,
    switchOrder,
    updateOrder,
  } = useOrder();
  const { Tables } = useAllTables()
  const [tableDropdownOpen, setTableDropdownOpen] = useState(false)

  const hasActiveOrder = activeOrder !== null && !!orders[activeOrder];
  const hasItems = hasActiveOrder && orders[activeOrder].items.length > 0;

  useEffect(() => {
    if (!hasActiveOrder) {
      setTable(undefined)
      return
    }

    if (!orders[activeOrder].tableId) return  // ← don't clear, just do nothing

    const matchedTable = Tables.find(t => t.id === orders[activeOrder].tableId)
    if (matchedTable) setTable(matchedTable)
  }, [activeOrder, orders, Tables])

  useEffect(() => {
    if (hasActiveOrder && orders[activeOrder].status === 'PAID') {
      switchOrder(0);
    }
  }, [activeOrder, orders]);

  const handleDiscardOrder = () => {
    if (activeOrder && orders[activeOrder].status !== 'OPEN') {
      Alert.alert("Cannot discard an order in progress");
      return;
    }
    Alert.alert(
      "Discard current order?",
      "This will delete all items and return to no active order.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => deleteOrder(activeOrder),
        },
      ]
    );
  };

  const handleSelectTable = (table: Table) => {
    setTable(table)
    setTableDropdownOpen(false)
  }

  const orderNumber = hasActiveOrder
    ? activeOrder.toString().padStart(4, "0")
    : null;


  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.headerRow, !hasActiveOrder && { justifyContent: "center" }]}>
        {hasActiveOrder ? (
          <View style={styles.headerActionGroup}>
            <Pressable
              style={({ pressed }) => [
                styles.trashIconButton,
                pressed && styles.headerButtonPressed,
              ]}
              onPress={handleDiscardOrder}
            >
              <Feather name="trash-2" size={18} color="white" />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.newOrderHeaderButton,
                isCreatingOrder && styles.buttonDisabled,
                pressed && styles.headerButtonPressed,
              ]}
              disabled={isCreatingOrder}
              onPress={onCreateOrder}
            >
              <Text style={styles.headerButtonLabel}>New Order</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.headerButtonNew,
              isCreatingOrder && styles.buttonDisabled,
              pressed && styles.headerButtonPressed,
            ]}
            disabled={isCreatingOrder}
            onPress={onCreateOrder}
          >
            <Text style={styles.headerButtonLabel}>New Order</Text>
          </Pressable>
        )}

        {hasActiveOrder && (
          <View style={styles.meta}>
            <Text style={styles.metaLabel}>Order Number</Text>
            <Text style={styles.metaValue}>#{orderNumber}</Text>

            {/* Table pill + dropdown */}
            <View style={styles.tableDropdownWrapper}>
              {tableDropdownOpen && (
                <Pressable
                  style={styles.tableDropdownBackdrop}
                  onPress={() => setTableDropdownOpen(false)}
                />
              )}
              <Pressable
                style={styles.tablePill}
                onPress={() => setTableDropdownOpen(prev => !prev)}
              >
                <Text style={styles.tablePillLabel}>{table ? "Table #" + table?.number : "Select Table"}</Text>
                <Feather
                  name={tableDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={14}
                  color={C.text}
                  style={{ marginLeft: 6 }}
                />
              </Pressable>

              {tableDropdownOpen && (
                <ScrollView style={styles.tableDropdown} nestedScrollEnabled>
                  <Pressable
                    style={styles.tableDropdownOption}
                    onPress={() => {
                      setTable(null as any)
                      setTableDropdownOpen(false)
                    }}
                  >
                    <Text style={styles.tableDropdownOptionText}>No Table</Text>
                  </Pressable>
                  {(Tables).filter(table => table.status === "AVAILABLE").map((table) => {
                    console.log(table)
                    return (
                      <Pressable
                        key={table.id}
                        style={({ pressed }) => [
                          styles.tableDropdownOption,
                          pressed && styles.tableDropdownOptionPressed,
                          orders[activeOrder!]?.tableId === table.id && styles.tableDropdownOptionActive,
                        ]}
                        onPress={() => handleSelectTable(table)}
                      >
                        <Text style={styles.tableDropdownOptionText}>
                          Table #{table.number}
                        </Text>
                      </Pressable>
                    )
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        )}
      </View>

      {!hasActiveOrder ? (
        <View style={styles.emptyPanel}>
          <Text style={styles.helpText}>
            Tap "New Order" to begin taking an order.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.itemsSection}>
            <Text style={styles.sectionTitle}>Items in Cart</Text>
            {!hasItems ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyText}>No items in order yet.</Text>
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.itemsList}>
                {orders[activeOrder]!.items.map((item: OrderItem) => {
                  let isEditing = false
                  let isSelectable = item.status == 'OPEN'
                  if (editOrderItem)
                    isEditing = editOrderItem.id === item.id
                  return (
                    <Pressable key={item.id} disabled={!isSelectable} style={[
                      styles.itemRow,
                      isEditing && styles.editingOrder,
                    ]}
                      onPress={() => setEditOrderItem(isEditing ? undefined : item)}>
                      <View style={styles.itemTextCol}>
                        <Text style={[styles.itemName, !isSelectable && styles.disabled]}>
                          {item.quantity} × {item.name}
                        </Text>
                        <Text style={styles.itemOptions}>
                          {item.options?.map(option => option.name).join(", ")}
                        </Text>
                      </View>
                      <Text style={styles.itemPrice}>
                        ${(item.totalPrice * item.quantity).toFixed(2)}
                      </Text>
                    </Pressable>
                  )
                })}
              </ScrollView>
            )}
          </View>

          {editOrderItem && (
            <View style={styles.editRow}>
              <Pressable
                style={styles.iconActionBtn}
                onPress={() => {
                  const menuItem = items.find(item => item.id === editOrderItem.menuItemId) ?? null;
                  setEditOrderItem(editOrderItem);
                  setVisible(true);
                  setItem(menuItem);
                }}
              >
                <Feather name="edit-2" size={18} color="#2c8efd" />
              </Pressable>

              <Pressable
                style={styles.iconActionBtn}
                onPress={() => onOpenNoteModal(editOrderItem)}
              >
                <Feather name="file-text" size={18} color="#2c8efd" />
              </Pressable>

              <Pressable
                style={[styles.iconActionBtn, styles.iconActionBtnDanger]}
                onPress={() => {
                  removeOrderItem(editOrderItem.id);
                  setEditOrderItem(undefined);
                }}
              >
                <Feather name="trash-2" size={18} color="#e24b4b" />
              </Pressable>
            </View>
          )}

          <View style={styles.summarySection}>
            <SummaryRow label="Subtotal" value={orders[activeOrder]!.subtotal} styles={styles} />
            <SummaryRow label="Tax" value={orders[activeOrder]!.tax} styles={styles} />
            <SummaryRow label="Total" value={orders[activeOrder]!.total} bold styles={styles} />
          </View>

          <View style={styles.footerRow}>
            <Pressable
              style={({ pressed }) => [
                styles.secondaryButton,
                (isActionLoading || (!table && !orders[activeOrder].tableId)) && styles.buttonDisabled,
                pressed && styles.secondaryButtonPressed,
              ]}
              disabled={isActionLoading || (!table && !orders[activeOrder].tableId)}
              onPress={onHoldOrder}
            >
              <Text style={styles.secondaryButtonLabel}>Hold Order</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                (isActionLoading) && styles.buttonDisabled,
                pressed && styles.primaryButtonPressed,
              ]}
              disabled={isActionLoading}
              onPress={onProceed}
            >
              <Text style={styles.primaryButtonLabel}>Proceed</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

type SummaryRowProps = {
  label: string;
  value: number;
  bold?: boolean;
  styles: ReturnType<typeof createStyles>;
};

function SummaryRow({ label, value, bold, styles }: SummaryRowProps) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, bold && styles.summaryLabelBold]}>{label}</Text>
      <Text style={[styles.summaryValue, bold && styles.summaryValueBold]}>${value.toFixed(2)}</Text>
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, borderRadius: 16 },
    headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
    headerButton: { borderRadius: 15 },
    headerButtonNew: {
      backgroundColor: C.brand,
      paddingVertical: 15,
      borderRadius: 20,
      minWidth: 260,
      alignItems: "center",
    },
    editingOrder: {
      borderWidth: 2,
      borderColor: "#2c8efd",
      backgroundColor: "rgba(133, 188, 251, 0.12)",
    },
    headerButtonTrash: {
      backgroundColor: "#CC4444",
      paddingVertical: 20,
      borderRadius: 15,
      minWidth: 120,
      alignItems: "center",
      marginBottom: 6,
    },
    headerButtonPressed: { opacity: 0.85 },
    headerButtonLabel: { fontSize: 16, fontWeight: "500", color: C.brandTextButton },
    headerButtonLabelTrash: { color: "white" },
    headerActionGroup: { flexDirection: "row", alignItems: "center", position: "relative" },
    trashIconButton: {
      width: 45,
      height: 60,
      borderRadius: 12,
      backgroundColor: "#CC4444",
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
      zIndex: 2,
    },
    newOrderHeaderButton: {
      height: 60,
      borderRadius: 12,
      backgroundColor: C.brand,
      paddingRight: 8,
      paddingLeft: 26,
      marginLeft: -20,
      position: "relative",
      zIndex: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    meta: { marginLeft: 12 },
    metaLabel: { fontSize: 16, fontWeight: "300", color: C.subtext },
    metaValue: { fontSize: 20, fontWeight: "600", color: C.text, marginBottom: -4 },
    tableDropdownWrapper: { position: "relative", zIndex: 50 },
    tableDropdownBackdrop: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 49,
    },
    tablePill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      borderRadius: 18,
      borderWidth: 2,
      borderColor: C.border,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginTop: 10,
      marginLeft: -5,
    },
    tablePillLabel: { fontSize: 16, color: C.text },
    tableDropdown: {
      position: "absolute",
      top: 50,
      left: -5,
      width: 160,
      maxHeight: 200,
      backgroundColor: C.surface,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      zIndex: 50,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 10,
    },
    tableDropdownOption: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    tableDropdownOptionPressed: { backgroundColor: C.background },
    tableDropdownOptionActive: { backgroundColor: C.brand + "22" },
    tableDropdownOptionText: { fontSize: 14, fontWeight: "700", color: C.text },
    emptyPanel: { flex: 1, justifyContent: "center", alignItems: "center" },
    helpText: { fontSize: 12, color: C.subtext, textAlign: "center" },
    itemsSection: { flex: 1, marginBottom: 12 },
    sectionTitle: { fontSize: 20, fontWeight: "600", color: C.subtext, marginBottom: 12 },
    emptyState: {
      flex: 1,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      justifyContent: "center",
      alignItems: "center",
    },
    emptyText: { fontSize: 18, color: C.subtext },
    itemsList: { paddingVertical: 4 },
    itemRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      paddingVertical: 4,
      paddingHorizontal: 6,
      borderRadius: 12,
      marginBottom: 0,
    },
    itemTextCol: { flex: 1, paddingRight: 8 },
    itemTextSelected: { color: C.brandTextButton },
    itemName: { fontSize: 14, fontWeight: "500", color: C.text },
    itemOptions: { fontSize: 11, marginTop: 2, color: C.text },
    itemPrice: { fontSize: 13, fontWeight: "600", color: C.text },
    summarySection: { borderTopWidth: 1, borderTopColor: C.border, paddingTop: 8, marginBottom: 8 },
    summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
    summaryLabel: { fontSize: 16, color: C.subtext },
    summaryLabelBold: { fontWeight: "700", color: C.text },
    summaryValue: { fontSize: 16, color: C.text },
    summaryValueBold: { fontWeight: "700" },
    footerRow: { flexDirection: "row", gap: 15 },
    secondaryButton: {
      flex: 1,
      borderRadius: 30,
      borderWidth: 1,
      borderColor: C.border,
      paddingVertical: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.surface,
    },
    secondaryButtonPressed: { opacity: 0.5 },
    secondaryButtonLabel: { fontSize: 16, fontWeight: "600", color: C.text },
    primaryButton: {
      flex: 1,
      borderRadius: 30,
      paddingVertical: 10,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.brand,
    },
    primaryButtonPressed: { opacity: 0.5 },
    primaryButtonLabel: { fontSize: 16, fontWeight: "600", color: C.brandTextButton },
    editRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
    iconActionBtn: {
      width: 80,
      height: 44,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: "rgba(44,142,253,0.35)",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: "white",
    },
    iconActionBtnDanger: { borderColor: "rgba(226,75,75,0.35)" },
    disabled: { opacity: 0.5, color: C.brandText },
    buttonDisabled: { opacity: 0.55 },
    noteModalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 100,
    },
    noteModal: {
      backgroundColor: C.surface,
      borderRadius: 16,
      padding: 20,
      width: 320,
      gap: 12,
    },
    noteModalTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: C.text,
      marginBottom: 4,
    },
    noteModalInput: {
      borderWidth: 1,
      borderColor: C.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: C.text,
      backgroundColor: C.background,
    },
    noteModalFooter: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 10,
      marginTop: 4,
    },
    noteModalCancel: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: C.border,
    },
    noteModalCancelText: {
      color: C.subtext,
      fontWeight: '500',
    },
    noteModalConfirm: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: C.brand,
    },
    noteModalConfirmText: {
      color: C.brandTextButton,
      fontWeight: '600',
    },
  });