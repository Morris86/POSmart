import { Floor } from "../../generated/prisma/client";
import { prisma } from "../../prisma/prisma.config";
import { FloorPOST, FloorPUT, Table, TablePOST, TablePUT } from "../models/tables";
import { DateTime } from 'luxon'
/**
 * helper method to make updating cleaner
 * @param { set, connect, disconnect } these are options based on what the user is doing
 * @returns returns new mapping of options for item
 */
const normalizeRelUpdate = (
  { set, connect, disconnect }: { set?: number[], connect?: number[], disconnect?: number[] }
) => {
  if (set?.length) return { set: set.map(id => ({ id })) };
  if (connect?.length || disconnect?.length) {
    return {
      connect: connect?.map(id => ({ id })),
      disconnect: disconnect?.map(id => ({ id })),
    };
  }
  return undefined;
};
export class TableService {
  // Create a new table
  async createTable(data: TablePOST, restaurantId: number) {
    return prisma.table.create({
      data: {
        number: data.number,
        status: data.status ?? "AVAILABLE",
        x: data.x,
        y: data.y,
        w: data.w,
        h: data.h,
        shape: data.shape,
        floorId: data.floordId,
        restaurantId: restaurantId
      },
    });
  }

  async findTablesByRestaurant(restaurantId: number) {
    await this.disconnectStaleOrders(restaurantId);
    const cutoff = getDailyCutoff()

    return prisma.table.findMany({
      where: { restaurantId },
      orderBy: { number: 'asc' },
      include: {
        order: {
          where: {
            createdAt: { gte: cutoff }
          }
        }
      }
    });
  }

  async disconnectStaleOrders(restaurantId: number) {
    const cutoff = getDailyCutoff()

    const staleOrders = await prisma.order.findMany({
      where: {
        tableId: { not: null },
        createdAt: { lt: cutoff },
        table: { restaurantId },
      },
      select: { tableId: true },
    });

    const staleTableIds = staleOrders.map(o => o.tableId!);

    await Promise.all([
      prisma.order.updateMany({
        where: { tableId: { in: staleTableIds } },
        data: { tableId: null },
      }),
      prisma.table.updateMany({
        where: { id: { in: staleTableIds } },
        data: { status: "AVAILABLE" },
      }),
      // Catch orphaned OCCUPIED tables with no linked order
      prisma.table.updateMany({
        where: {
          restaurantId,
          status: "OCCUPIED",
          order: { is: null },
        },
        data: { status: "AVAILABLE" },
      }),
    ]);
  }
  async findByRestaurant(restaurantId: number) {
    await this.disconnectStaleOrders(restaurantId);
    const cutoff = getDailyCutoff()

    return prisma.floor.findMany({
      where: { restaurantId },
      include: {
        tables: {
          orderBy: { number: 'asc' },
          include: {
            order: {
              where: {
                createdAt: { gte: cutoff }
              },
              include: {
                items: {
                  include: {
                    options: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  // Get table by ID
  async findById(id: number) {
    return prisma.table.findUnique({
      where: { id },
      include: { order: true },
    });
  }

  // Update a table
  async updateTable(data: TablePUT, restaurantId: number) {
    return prisma.table.update({
      where: { id: data.id, restaurantId },
      data: {
        number: data.number,
        status: data.status,
        x: data.x,
        y: data.y,
        h: data.h,
        w: data.w,
        floorId: data.floordId,
        shape: data.shape,
      },
      include: {
        order: true
      }
    });
  }

  // Delete a table
  async deleteTable(id: number) {
    return prisma.table.delete({
      where: { id },
    });
  }

  async deleteFloor(id: number) {
    return prisma.floor.delete({
      where: { id }
    })
  }

  async addFloor(data: FloorPOST, restaurantId: number) {
    return prisma.floor.create({
      data: {
        label: data.label,
        restaurantId,
      }
    })
  }

  async updateFloor(data: FloorPUT, restaurantId: number) {
    return prisma.floor.update({
      where: { restaurantId, id: data.id },
      data: {
        label: data.label
      }
    })
  }
}

function getDailyCutoff(): Date {
  const now = DateTime.now().setZone('America/Denver')
  
  // If before 7am, cutoff is 7am yesterday so today's early orders are kept
  if (now.hour < 7) {
    return now.minus({ days: 1 }).set({ hour: 7, minute: 0, second: 0, millisecond: 0 }).toJSDate()
  }
  
  // Otherwise cutoff is 7am today
  return now.set({ hour: 7, minute: 0, second: 0, millisecond: 0 }).toJSDate()
}