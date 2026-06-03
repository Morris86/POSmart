import { TableShape, TableStatus } from "../../generated/prisma/enums"
import { Order } from "./order"

export interface Floor {
  id: number,
  label: string,
  tables: Table[],
}

export interface FloorPOST {
  label: string,
}

export interface FloorPUT {
  id: number
  label?: string,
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