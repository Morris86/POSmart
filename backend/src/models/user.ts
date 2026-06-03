import { Restaurant } from "./general";
import { Order } from "./order";

export interface User {
  id: number,
  name: string,
  username: string,
  password: string,
  role: Role,
  createdAd: Date,
  restaurantId: number,
  restaurant?: Restaurant,
  orders?: Order[]
}

export type Role = "OWNER" | "SERVER";
