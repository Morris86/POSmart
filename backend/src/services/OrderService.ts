import { prisma } from "../../prisma/prisma.config";
import { OrderItemWithOptions, OrderPOST, OrderPUT } from "../models/order";

export class OrderService {
  private getTableStatusFromOrderStatus(status?: string) {
    if (status === "OPEN" || status === "PENDING") return "OCCUPIED" as const;
    if (status === "PAID") return "DIRTY" as const;
    return "AVAILABLE" as const;
  }

  // Create a new order, optionally with orderItems
  async createOrder(data: OrderPOST, restaurantId: number) {
    const createdOrder = await prisma.order.create({
      data: {
        status: data.status,
        subtotal: data.subtotal,
        createdAt: data.createdAt,
        tax: data.tax,
        recUrl: data.recUrl,
        total: data.total,
        tableId: data.tableId,
        serverId: data.serverId,
        paymentIntentId: data.paymentIntentId,
        restaurantId: restaurantId,
        items: data.items
          ? {
            create: data.items.map(item => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity,
              name: item.name,
              basePrice: item.basePrice,
              totalPrice: item.totalPrice,
              status: item.status,
              options: item.options
                ? {
                  create: item.options.map(option => ({
                    name: option.name,
                    priceChange: option.priceChange,
                    menuItemOptionId: option.menuItemOptionId ?? null,
                  })),
                }
                : undefined,
            })),
          }
          : undefined,
      },
      include: {
        items: {
          include: {
            options: true,
          },
        },
      },
    });

    if (createdOrder.tableId !== null && createdOrder.tableId !== undefined) {
      await prisma.table.updateMany({
        where: { id: createdOrder.tableId, restaurantId },
        data: { status: this.getTableStatusFromOrderStatus(createdOrder.status) },
      });
    }

    return createdOrder;
  }

  async updateOrder(data: OrderPUT, restaurantId: number) {
    const existingOrder = await prisma.order.findFirst({
      where: { id: data.id, restaurantId },
      select: {
        id: true,
        status: true,
        tableId: true,
      },
    });

    if (!existingOrder) {
      throw new Error("Order not found");
    }

    const updatedOrder = await prisma.order.update({
      where: { id: data.id, restaurantId },
      data: {
        status: data.status,
        subtotal: data.subtotal,
        tax: data.tax,
        recUrl: data.recUrl,
        total: data.total,
        tableId: data.tableId,
        serverId: data.serverId,
        paymentIntentId: data.paymentIntentId,

        // ONLY append new items
        items: data.items
          ? {
            create: data.items.map(item => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity,
              name: item.name,
              basePrice: item.basePrice,
              totalPrice: item.totalPrice,
              status: item.status,
              options: item.options
                ? {
                  create: item.options.map(option => ({
                    name: option.name,
                    priceChange: option.priceChange,
                    menuItemOptionId: option.menuItemOptionId ?? null,
                  })),
                }
                : undefined,
            })),
          }
          : undefined,
      },
      include: {
        items: {
          include: {
            options: true,
          },
        },
      },
    });

    const previousTableId = existingOrder.tableId ?? null;
    const nextTableId = updatedOrder.tableId ?? null;
    const nextOrderStatus = updatedOrder.status ?? existingOrder.status;

    if (previousTableId !== null && previousTableId !== nextTableId) {
      await prisma.table.updateMany({
        where: { id: previousTableId, restaurantId },
        data: { status: "AVAILABLE" },
      });
    }

    if (nextTableId !== null) {
      await prisma.table.updateMany({
        where: { id: nextTableId, restaurantId },
        data: { status: this.getTableStatusFromOrderStatus(nextOrderStatus) },
      });
    }

    return updatedOrder;
  }

// Get all orders
  async findAll( restaurantId: number, afterDate?: Date) {
    return prisma.order.findMany({
      where: {
        createdAt: {
          gte: afterDate,
        },
        restaurantId
      },
      include: {
        items: { include: { options: true } }, // include menu item details
      },
      orderBy: {
        createdAt: 'asc' // or 'desc' for newest first
      }
    });
  }

  // Get order by ID
  async findById(id: number) {
    return prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { menuItem: true } },
      },
    });
  }

  // Delete an order
  async deleteOrder(id: number) {
    return prisma.order.delete({
      where: { id },
    });
  }
}

export const orderService = new OrderService();
