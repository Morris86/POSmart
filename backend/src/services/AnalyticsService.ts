import { prisma } from "../../prisma/prisma.config";

export class AnalyticsService {
  async getMenuItemsByPopularity(restaurantId: number) {
    return prisma.menuItem.findMany({
      where: { restaurantId },
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        imageUrl: true,
        isActive: true,
        categoryId: true,
        category: { select: { id: true, name: true } },
        orderItems: {
          select: { quantity: true },
        },
      },
      orderBy: {
        orderItems: { _count: "desc" },
      },
    });
  }
  async getPopularOptionCombinations(restaurantId: number) {
    return prisma.orderItem.findMany({
      where: { menuItem: { restaurantId } },
      select: {
        menuItemId: true,
        menuItem: { select: { name: true } },
        quantity: true,
        options: {
          select: { name: true, menuItemOptionId: true },
          orderBy: { name: "asc" },
        },
      },
    });
  }
}

export const analyticsService = new AnalyticsService();
