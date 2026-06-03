import { connect } from "http2";
import { prisma } from "../../prisma/prisma.config";
import { MenuItemPOST, MenuItemPUT, updateConnections } from "../models/menu";

/**
 * helper method to make updating cleaner
 * @param { set, connect, disconnect } these are options based on what the user is doing
 * @returns returns new mapping of options for item
 */
const normalizeRelUpdate = (
  { connect, disconnect }: updateConnections
) => {
  return {
    connect: connect?.map(id => ({ id })),
    disconnect: disconnect?.map(id => ({ id })),
  };

};


export class MenuItemService {
  async getAllMenuItems(restaurantId: number) {
    return prisma.menuItem.findMany({
      where: { restaurantId, isActive: true },
      include: {
        category: true,
        options: true,
        optionGroups: { include: { options: true, containedItems: true } },
      },
    });
  }

  async getMenuItemById(id: number) {
    return prisma.menuItem.findUnique({
      where: { id },
      include: {
        category: true,
        options: true,
        optionGroups: { include: { options: true } },
      },
    });
  }

  async createMenuItem(resId: number, data: MenuItemPOST) {
    return prisma.menuItem.create({
      data: {
        name: data.name,
        description: data.description,
        price: data.price,
        imageUrl: data.imageUrl,
        categoryId: data.categoryId,
        isActive: true,
        restaurantId: resId,
        options: data.options
          ? { connect: data.options.map(id => ({ id })) }
          : undefined,
        optionGroups: data.optionGroups
          ? { connect: data.optionGroups.map(id => ({ id })) }
          : undefined,
        groupsContainingItem: data.containedGroup
          ? { connect: data.containedGroup.map(id => ({ id })) }
          : undefined
      },
      include: {
        category: true,
        options: true,
        optionGroups: { include: { options: true } },
      },
    });
  }

  async updateMenuItem(
    menuItem: MenuItemPUT
  ) {
    return prisma.menuItem.update({
      where: { id: menuItem.id },
      data: {
        
        name: menuItem.name,
        description: menuItem.description,
        price: menuItem.price,
        imageUrl: menuItem.imageUrl,
        categoryId: menuItem.categoryId,
        isActive: menuItem.isActive,
        options: menuItem.options 
        ? normalizeRelUpdate({
          connect: menuItem.options.connect,
          disconnect: menuItem.options.disconnect
        })
        : undefined,

        optionGroups: menuItem.optionGroups
        ? normalizeRelUpdate({
          connect: menuItem.optionGroups.connect,
          disconnect: menuItem.optionGroups.disconnect
        })
        : undefined,

        groupsContainingItem: menuItem.containedGroup
        ? normalizeRelUpdate({
          connect: menuItem.containedGroup.connect,
          disconnect: menuItem.containedGroup.disconnect
        })
        : undefined,
      },
      include: {
        category: true,
        options: true,
        optionGroups: { include: { options: true } },
      },
    });
  }

  async deleteMenuItem(id: number) {
    return prisma.menuItem.delete({
      where: { id },
    });
  }
}

export const menuItemService = new MenuItemService();
