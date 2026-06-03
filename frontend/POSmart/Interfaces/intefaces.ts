export interface ApiErrorResponse {
  error?: string;
  message?: string;
}

export type HeadersMap = Record<string, string>

export type updateConnections = {
  connect: number[];
  disconnect: number[];
}

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  category: MenuCategory;
  categoryId: number;
  optionGroups?: MenuItemOptionGroup[];
  containedGroups?: MenuItemOptionGroup[],
  options?: MenuItemOption[];
  timesOrdered?: number;
  popularCombos?: { options: string[]; count: number }[];
}

export interface MenuItemPOST {
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  categoryId: number;
  optionGroups?: number[];
  containedGroup?: number[];
  options?: number[];
}

export interface MenuItemPUT {
  id: number;
  name?: string;
  description?: string;
  price?: number;
  imageUrl?: string;
  categoryId?: number;
  optionGroups?: updateConnections;
  containedGroup?: updateConnections
  options?: updateConnections;
}

export interface MenuCategory { // should they have to say what menu items belong to it
  id: number;
  name: string;
  menuItems?: MenuItem[];
}

export interface MenuCategoryPOST {
  name: string;
  menuItems?: number[]
}
export interface MenuCategoryPUT {
  id: number;
  name?: string;
  menuItems?: updateConnections;
}

export interface MenuItemOptionGroup {
  id: number;
  multiple: boolean;
  name: string;
  required: boolean;
  menuItems?: MenuItem[];
  containedItems?: MenuItem[];
  options?: MenuItemOption[];

}

export interface MenuItemOptionGroupPost {
  multiple: boolean;
  name: string;
  required: boolean;
  menuItems?: number[]; // what it belongs in
  containedItems?: number[]; // what menu items belong 
  options?: number[];
}

export interface MenuItemOptionGroupPut {
  id: number;
  multiple?: boolean;
  name?: string;
  required?: boolean;
  menuItems?: updateConnections;
  containedItems?: updateConnections;
  options?: updateConnections;
}

export interface MenuItemOption {
  id: number;
  name: string;
  priceDelta: number;
  optionGroup?: MenuItemOptionGroup[]
}
export interface MenuItemOptionPost {
  name: string;
  priceDelta: number;
  menuItems?: number[];
  optionGroup?: number[];
}

export interface MenuItemOptionPut {
  id: number;
  name?: string;
  priceDelta?: number;
  menuItems?: updateConnections;
  optionGroup?: updateConnections;

}


export interface Order {
  id: number;
  status: OrderStatus;
  createdAt: Date;
  total: number;
  subtotal: number;
  tax: number;
  paymentIntentId?: string;
  recUrl?: string;
  tableId?: number | null;
  serverId?: number | null;
  items: OrderItem[];
}

export interface OrderPOST {
  status: OrderStatus;
  createdAt: Date;
  total: number;
  subtotal: number;
  tax: number;
  paymentIntentId?: string;
  recUrl?: string;
  tableId?: number | null;
  serverId?: number | null;
  items: OrderItem[];
}

export interface OrderPUT {
  id: number;
  status?: OrderStatus;
  total?: number;
  subtotal?: number;
  tax?: number;
  recUrl?: string;
  paymentIntentId?: string;
  tableId?: number | null;
  serverId?: number | null;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number | string;
  status: OrderStatus;
  orderId: number;
  menuItemId: number;
  name: string;
  basePrice: number;
  totalPrice: number;
  quantity: number;
  options?: OrderItemOptions[]
}


export interface OrderItemOptions {
  MenuItemOptionId: number;
  name: string;
  priceChange: number;
}

export interface User extends token {
  createdAt: Date
  restaurantId: number,
  name: string
}

export interface userObj {
  username: string,
  password: string,
}

export interface userPUT {
  id: number,
  name?:string
  username?: string,
  password?: string,
  role: 'OWNER' | 'SERVER'
}

export interface DBUser {
  id: number,
  username: string,
  createdAt: Date,
  role: 'OWNER' | 'SERVER'
  name: string,
}

export interface signinUser extends userObj {
  name: string,
  email: string
  role: Role,
  resId?: number,
}

export interface token {
  id: number
  username: string
  role: 'OWNER' | 'SERVER'
  restaurantId: number
  stripe_account_id: string,
  name: string,
}

export type OrderStatus = "OPEN" | "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";

export type Role = "OWNER" | "SERVER"

export type receiptStuff = {
  paymentIntentId: string, email: string, order: Order, tax: number, tip: number, total: number
}

export interface Restaurant {
  id: number,
  name: string,
  address: string,
}

export interface loggedRestaurant extends Restaurant {
  stripe_account_id: string
}

export interface Floor {
  id: number,
  label: string,
  tables: Table[]
}
export interface FloorPOST {
  label: string,
}
export interface FloorPUT {
  id: number,
  label?: string,
  tables?: Table[]
}

export interface Table {
  id: number,
  number: number,
  status: TableStatus,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TableShape,
  floordId: number,
  order: Order
}
export interface TablePUT {
  id: number,
  number?: number,
  status?: TableStatus,
  x?: number,
  y?: number,
  w?: number,
  h?: number,
  shape?: TableShape,
  floordId?: number,
}
export interface TablePOST {
  number: number,
  status: TableStatus,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: TableShape,
  floordId: number,
}

export type TableShape = "round" | "square" | "rect"
export type TableStatus = "AVAILABLE" | "OCCUPIED" | "DIRTY"