import React, { useMemo } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  TableMoveTarget,
  TableOrderPanelData,
  TableStatusLight,
} from "@/Interfaces/tables";
import { OrderStatus } from "@/Interfaces/intefaces";
import { ThemeColors, useTheme } from "@/theme/colors";

const ORDER_STATUSES: OrderStatus[] = ["OPEN", "PENDING", "PAID", "CANCELLED"];

const STATUS_BADGE_COLORS: Record<OrderStatus, string> = {
  OPEN: "#2F9E44",
  PENDING: "#E67700",
  PAID: "#1C7ED6",
  CANCELLED: "#C92A2A",
  REFUNDED: "#724dad"
};

const TABLE_LIGHT_COLORS: Record<TableStatusLight, string> = {
  green: "#22C55E",
  yellow: "#F59E0B",
  red: "#EF4444",
};

type TableStatusPanelProps = {
  tableId: number;
  tableLight: TableStatusLight;
  order: TableOrderPanelData | null;
  moveTargets: TableMoveTarget[];
  selectedMoveTargetId: number | null;
  onClose: () => void;
  onSelectMoveTarget: (targetId: number) => void;
  onChangeStatus: (nextStatus: OrderStatus) => void;
  onMoveOrder: () => void;
  onStartOrder: () => void;
  isLoading: boolean
};

export default function TableStatusPanel({
  tableId,
  tableLight,
  order,
  moveTargets,
  selectedMoveTargetId,
  onClose,
  onSelectMoveTarget,
  onChangeStatus,
  onMoveOrder,
  onStartOrder,
  isLoading
}: TableStatusPanelProps) {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const canMoveOrder = !!order && !!selectedMoveTargetId;

  return (
    <View style={styles.sidePanel}>
      <View style={styles.headerRow}>
        <View>
          <View style={styles.tableTitleRow}>
            <View
              style={[
                styles.tableLight,
                { backgroundColor: TABLE_LIGHT_COLORS[tableLight] },
              ]}
            />
            <Text style={styles.title}>Table #{tableId}</Text>
          </View>
          <Text style={styles.subtitle}>Status Window</Text>
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>

      {!order ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No active order</Text>
          <Text style={styles.emptyBody}>
            This UI is ready to show active order details once wiring is added.
          </Text>
          <Pressable style={styles.primaryBtn} onPress={onStartOrder}>
            <Text style={styles.primaryBtnText}>Start Order</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Current Order</Text>
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Ticket</Text>
                <Text style={styles.metaValue}>{order.ticketCode}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Opened</Text>
                <Text style={styles.metaValue}>{order.openedAtLabel}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Server</Text>
                <Text style={styles.metaValue}>{order.serverLabel}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Guests</Text>
                <Text style={styles.metaValue}>{order.guests}</Text>
              </View>
              <View style={styles.totalsDivider} />
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Subtotal</Text>
                <Text style={styles.metaValue}>${order.subtotal.toFixed(2)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.metaLabel}>Tax</Text>
                <Text style={styles.metaValue}>${order.tax.toFixed(2)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>${order.total.toFixed(2)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Status</Text>
            <View style={styles.statusRow}>
              {ORDER_STATUSES.map((status) => {
                const isActive = order.status === status;
                return (
                  <Pressable
                    key={status}
                    disabled={isLoading}
                    onPress={() => onChangeStatus(status)}
                    style={[
                      styles.statusPill,
                      isLoading && styles.primaryBtnDisabled,
                      isActive && {
                        borderColor: STATUS_BADGE_COLORS[status],
                        backgroundColor: `${STATUS_BADGE_COLORS[status]}22`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        isActive && { color: STATUS_BADGE_COLORS[status] },
                      ]}
                    >
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Items</Text>
            <View style={styles.itemsCard}>
              {order.items.map((item) => (
                <View key={item.id.toString()} style={styles.itemRow}>
                  <View style={styles.itemTextCol}>
                    <Text style={styles.itemName}>
                      {item.quantity} x {item.name}
                    </Text>
                    {!!item.modifiers?.length && (
                      <Text style={styles.itemMeta}>
                        {item.modifiers.join(", ")}
                      </Text>
                    )}
                    {!!item.note && <Text style={styles.itemNote}>Note: {item.note}</Text>}
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Move Order</Text>
            <View style={styles.moveTargetGrid}>
              {moveTargets.map((target) => {
                const isSelected = selectedMoveTargetId === target.id;
                return (
                  <Pressable
                    key={target.id}
                    disabled={target.isUnavailable}
                    onPress={() => onSelectMoveTarget(target.id)}
                    style={[
                      styles.moveTargetBtn,
                      isSelected && styles.moveTargetBtnSelected,
                      target.isUnavailable && styles.moveTargetBtnDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.moveTargetPrimary,
                        isSelected && styles.moveTargetPrimarySelected,
                      ]}
                    >
                      T{target.number}
                    </Text>
                    <Text style={styles.moveTargetSecondary}>{target.floorLabel}</Text>
                    {target.isUnavailable && (
                      <Text style={styles.moveTargetBlocked}>Occupied</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              disabled={!canMoveOrder || isLoading}
              onPress={onMoveOrder}
              style={[styles.primaryBtn, (!canMoveOrder || isLoading) && styles.primaryBtnDisabled]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={C.brandTextButton} />
              ) : (
                <Text style={styles.primaryBtnText}>Move Order</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    sidePanel: {
      flex: 1,
      width: "100%",
      backgroundColor: C.surface,
      borderLeftWidth: 1,
      borderLeftColor: C.border,
      paddingHorizontal: 16,
      paddingVertical: 18,
      shadowColor: "#000",
      shadowOpacity: 0.1,
      shadowRadius: 10,
      shadowOffset: { width: -2, height: 0 },
      elevation: 6,
    },
    headerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    tableTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    tableLight: {
      width: 12,
      height: 12,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: "#fff",
    },
    title: {
      fontSize: 22,
      fontWeight: "800",
      color: C.text,
    },
    subtitle: {
      color: C.subtext,
      marginTop: 2,
    },
    closeBtn: {
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: C.muted,
    },
    closeText: {
      color: C.text,
      fontWeight: "700",
    },
    content: {
      gap: 14,
      paddingBottom: 24,
    },
    section: {
      gap: 10,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: C.text,
    },
    summaryCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.muted,
      padding: 12,
      gap: 8,
    },
    summaryRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    metaLabel: {
      color: C.subtext,
      fontSize: 14,
    },
    metaValue: {
      color: C.text,
      fontSize: 14,
      fontWeight: "600",
    },
    totalsDivider: {
      borderTopWidth: 1,
      borderTopColor: C.border,
      marginVertical: 2,
    },
    totalLabel: {
      color: C.text,
      fontSize: 15,
      fontWeight: "700",
    },
    totalValue: {
      color: C.text,
      fontSize: 15,
      fontWeight: "800",
    },
    statusRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    statusPill: {
      borderRadius: 999,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    statusPillText: {
      fontWeight: "700",
      color: C.subtext,
    },
    itemsCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
      padding: 12,
      gap: 10,
    },
    itemRow: {
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      paddingBottom: 10,
    },
    itemTextCol: {
      gap: 4,
    },
    itemName: {
      fontSize: 14,
      fontWeight: "600",
      color: C.text,
    },
    itemMeta: {
      fontSize: 12,
      color: C.subtext,
    },
    itemNote: {
      fontSize: 12,
      color: C.subtext,
      fontStyle: "italic",
    },
    moveTargetGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    moveTargetBtn: {
      width: "31%",
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      paddingVertical: 10,
      alignItems: "center",
      backgroundColor: C.surface,
    },
    moveTargetBtnSelected: {
      borderColor: C.brand,
      backgroundColor: `${C.brand}16`,
    },
    moveTargetBtnDisabled: {
      opacity: 0.5,
    },
    moveTargetPrimary: {
      fontSize: 14,
      fontWeight: "700",
      color: C.text,
    },
    moveTargetPrimarySelected: {
      color: C.brand,
    },
    moveTargetSecondary: {
      fontSize: 11,
      color: C.subtext,
    },
    moveTargetBlocked: {
      fontSize: 10,
      marginTop: 2,
      color: "#C92A2A",
      fontWeight: "600",
    },
    emptyState: {
      marginTop: 18,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.muted,
      padding: 14,
      gap: 10,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: C.text,
    },
    emptyBody: {
      fontSize: 13,
      lineHeight: 18,
      color: C.subtext,
    },
    primaryBtn: {
      marginTop: 2,
      borderRadius: 10,
      backgroundColor: C.brand,
      paddingVertical: 10,
      alignItems: "center",
    },
    primaryBtnDisabled: {
      opacity: 0.55,
    },
    primaryBtnText: {
      color: C.brandTextButton,
      fontWeight: "700",
      fontSize: 14,
    },
  });
