import { Order, OrderStatus, TableStatus } from "./intefaces";
export type TableShape = "square" | "rect" | "round";

export type TableLayoutNode = {
  tableId: number;
  number?: number;
  floorId: number;
  x: number;
  y: number;
  w: number;
  h: number;
  shape: TableShape;
  status?: TableStatus;
  order?: Order | null;
};

export type FloorLayout = {
  id: number;
  label: string;
  tables: TableLayoutNode[];
};

export type RestaurantTableLayout = {
  floors: FloorLayout[];
};

export type TableStatusLight = "green" | "yellow" | "red";

export type TableOrderPanelItem = {
  id: string | number;
  quantity: number;
  name: string;
  modifiers?: string[];
  note?: string;
};

export type TableOrderPanelData = {
  orderId: number;
  ticketCode: string;
  status: OrderStatus;
  openedAtLabel: string;
  serverLabel: string;
  subtotal: number;
  tax: number;
  total: number;
  items: TableOrderPanelItem[];
};

export type TableMoveTarget = {
  id: number;
  number?: number,
  floodId: number,
  floorLabel: string;
  tableId: number;
  isUnavailable?: boolean;
};
