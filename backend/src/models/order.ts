import { OrderItemOption } from "../../generated/prisma/client";

// return object sent back to frontend
export interface Order {
  id: number;
  status: OrderStatus;
  createdAt: Date;
  total: number;
  subtotal: number;
  tax: number;
  paymentIntentId?: string,
  recUrl?: string;
  tableId?: number | null;
  serverId?: number | null;
  items?: OrderItem[];
}

// Expected object to recieve on a POST req to /order/
export interface OrderPOST {
  createdAt: Date;
  status?: OrderStatus;
  total: number;
  subtotal: number;
  recUrl?: string;
  tax: number;
  paymentIntentId?: string,
  tableId?: number | null;
  serverId?: number | null;
  items: OrderItemPOST[];
}

// Expected object to recieve on a PUT req to /order/
export interface OrderPUT {
  id: number;
  status?: OrderStatus;
  total?: number;
  subtotal?: number;
  recUrl?: string;
  tax?: number;
  paymentIntentId?: string,
  tableId?: number | null;
  serverId?: number | null;
  items?: OrderItemPOST[];
}

// normal OrderItem, since they're created by an Order I'm not sure how often we'll use this
export interface OrderItem {
  id: number;
  orderId: number;
  menuItemId: number;
  name: string;
  basePrice: number;
  totalPrice: number;
  quantity: number;
  options?: OrderItemOption[]
}

// really only used to represent items sent in POST request for Order creation
export interface OrderItemPOST {
  status?: OrderStatus;
  orderId: number;
  menuItemId: number;
  name: string;
  basePrice: number;
  totalPrice: number;
  quantity: number;
  options?: OrderItemOption[]
}

// above
export interface OrderItemPUT {}

export interface OrderItemWithOptions extends OrderItem {
  options: OrderItemOption[]
}

export enum OrderStatus {
  OPEN = "OPEN",
  PENDING = "PENDING",
  PAID = "PAID",
  CANCELLED = "CANCELLED",
}