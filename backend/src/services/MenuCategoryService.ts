import { connect } from "http2";
import { prisma } from "../../prisma/prisma.config";
import { MenuCategory, MenuCategoryPOST } from "../models/menu";

export class MenuCategoryService {
  /**
   * Create a new menu category for a restaurant
   */
  async createCategory(resId: number, data: MenuCategoryPOST) {
    return prisma.menuCategory.create({
      data: {
        name: data.name,
        restaurantId: resId,
        menuItems: data.menuItems
          ? {
            connect: data.menuItems.map(id => ({ id })),
          }
          : undefined,
      },
      include: {
        menuItems: true,
      },
    });
  }

  /**
   * Get all menu categories for a restaurant
   */
  async getCategoriesByRestaurant(restaurantId: number) {
    return prisma.menuCategory.findMany({
      where: { restaurantId },
      include: {
        menuItems: true, // include linked menu items
      }
    });
  }

  /**
   * Get a single category by ID
   */
  async getCategoryById(id: number) {
    return prisma.menuCategory.findUnique({
      where: { id },
      include: {
        menuItems: true,
      }
    });
  }

  /**
   * Update a category
   */
  async updateCategory(
    id: number,
    data: {
      name?: string;
      menuItems?: {
        connect: number[];
        disconnect: number[];
      };
    }
  ) {
    return prisma.menuCategory.update({
      where: { id },
      data: {
        name: data.name,
        menuItems: data.menuItems
          ? {
            connect: data.menuItems.connect?.map(id => ({ id })),

            disconnect: data.menuItems.disconnect?.map(id => ({ id })),
          }
        : undefined,
    },
    include: {
      menuItems: true,
    },
  });
}
  /**
   * Delete a category
   */
  async deleteCategory(id: number) {
    return prisma.menuCategory.delete({
      where: { id },
    });
  }
}

export const menuCategoryService = new MenuCategoryService();