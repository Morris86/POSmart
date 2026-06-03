import { OrderItemOption } from "../../generated/prisma/client";
import { prisma } from "../../prisma/prisma.config";
import { OrderItem, OrderItemPOST } from "../models/order";

export class OrderItemService {
  async createOrderItem(data: OrderItemPOST) {
    return prisma.orderItem.create({
      data: {
        orderId: data.menuItemId,
        status: data.status,
        menuItemId: data.menuItemId,
        quantity: data.quantity,
        name: data.name,
        basePrice: data.basePrice,
        totalPrice: data.totalPrice,
        options: data.options
          ? { create: data.options.map(option => ({ 
            name: option.name,
            priceChange: option.priceChange,
            menuItemOptionId: option.menuItemOptionId ?? null,
           })) }
          : undefined,
      },
      include: {
        menuItem: true,
        options: true,
      },
    });
  }

  async getOrderItemById(id: number) {
    return prisma.orderItem.findUnique({ where: { id }, include: {
        menuItem: true,
        options: true
      } });
  }

  async getOrderItems() {
    return prisma.orderItem.findMany({
      include: {
        menuItem: true,
        options: true
      }
    });
  }

  async deleteOrderItem(id: number) {
    return prisma.orderItem.delete({
      where: { id },
    });
  }
}