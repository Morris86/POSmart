import { Order, OrderItem, OrderPOST, OrderStatus } from "@/Interfaces/intefaces";

/**
 * Calculates totals for an order with tax
 */
export const calculateTotal = (order: OrderPOST) => {
  const TAX_RATE = 1.0925;

  const subtotal = order.items.reduce((sum, item) => {
    return sum + item.totalPrice * item.quantity;
  }, 0);

  const total = subtotal * TAX_RATE;
  const tax = total - subtotal;
  return { total, subtotal, tax };
};

/**
 * Finds an index of a matching item based on options.
 */
export const findMatchingItem = (items: OrderItem[], item: OrderItem) => {
  const optionsKey = JSON.stringify(item.options ?? []);

  const existingIndex = items.findIndex(existing =>
    existing.menuItemId === item.menuItemId &&
    existing.status === item.status &&
    existing.id !== item.id &&
    JSON.stringify(existing.options ?? []) === optionsKey
  );

  return existingIndex;
};

/**
 * Merges item into item that already exists
 */
export const mergeItems = (existingIndex: number, updatedItems: OrderItem[], item: OrderItem) => {
  const existing = updatedItems[existingIndex];
  updatedItems[existingIndex] = {
    ...existing,
    quantity: existing.quantity + item.quantity,
    totalPrice: item.totalPrice,
  };
  return updatedItems;
};
