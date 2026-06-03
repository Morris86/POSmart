import { Restaurant } from "./general";
import { OrderItem, OrderItemOption, User } from "../../generated/prisma/client";

export type updateConnections = {
  connect: number[];
  disconnect: number[];
}

export interface MenuCategory {
  id: number;
  name: string;
  menuItems: MenuItem[];
  restaurantId: number;
}
export interface MenuCategoryPOST {
  name: string;
  restaurantId: number;
  menuItems?: number[]
}
export interface MenuCategoryPUT {
  id: number;
  name?: string;
  restaurantId: number;
  menuItems?: updateConnections;
}

// these are similar to the order comments you get the gist

export interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl?: string;
  categoryId: number;
  restaurantId: number;
  optionGroups?: number[];
  options?: number[];
  containedGroup?: number[];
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
  isActive?: boolean,
  imageUrl?: string;
  categoryId?: number;
  restaurantId: number;
  optionGroups?: updateConnections;
  containedGroup?: updateConnections
  options?: updateConnections;
}

export interface MenuItemOptionGroup {
  id: number;
  name: string;
  required: boolean;
  containedItems?: MenuItem[];
  menuItems?: MenuItem[]
  options?: MenuItemOption[];
}

export interface MenuItemOptionGroupPOST {
  multiple: boolean;
  name: string;
  required: boolean;
  containedItems?: number[]; // menu items 
  restaurantId: number; 
  menuItems?: number[]
  options?: number[];
}

export interface MenuItemOptionGroupPUT {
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
  optionGroup: MenuItemOptionGroup[]
}
export interface MenuItemOptionPOST {
  name: string;
  priceDelta: number;
  menuItems?: number[];
  optionGroup?: number[];
  restaurantId: number; 
}

export interface MenuItemOptionPUT {
  id: number;
  name?: string;
  priceDelta?: number;
  menuItems?: updateConnections;
  optionGroup?: updateConnections;
}

