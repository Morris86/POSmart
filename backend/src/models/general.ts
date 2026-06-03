import { MenuCategory, MenuItem, Table } from "./menu";
import { User } from "./user";

export interface postRestaurant {
  name: string,
  address: string,
  stripeId: string,
}

export interface Restaurant {
  id: number,
  name: string,
  address: string,
  createdAt: Date,
  stripeId: string,
  users: User[],
  tables: Table[],
  menuItems: MenuItem[],
  categories: MenuCategory[],

}