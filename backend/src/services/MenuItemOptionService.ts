import { prisma } from "../../prisma/prisma.config";
import { MenuItemOption, MenuItemOptionGroupPOST, MenuItemOptionGroupPUT, MenuItemOptionPOST, MenuItemOptionPUT } from "../models/menu";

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

export class MenuItemOptionService {
  // Get all options for a specific menu item
  async getOptionsForMenuItem(menuItemId: number) {
    return prisma.menuItemOption.findMany({
      where: {
        menuItems: {
          some: { id: menuItemId }
        }
      },
      include: {
        optionGroup: true,
      },
    });
  }

  async getOptionById(optionId: number) {
    return prisma.menuItemOption.findUnique({
      where: { id: optionId }
    })
  }

  async getAllOptions(restaurantId: number) {
    return prisma.menuItemOption.findMany({
      where: { restaurantId: restaurantId },
      include: {
        optionGroup: true,
      },
    })
  }


  // Get options belonging to a specific option group
  async getOptionsForGroup(groupId: number) {
    return prisma.menuItemOption.findMany({
      where: {
        optionGroup: {
          some: { id: groupId },
        },
      },
      include: {
        menuItems: true,       // optional, if you want to see which items can use this option
        optionGroup: true,     // optional, shows group metadata
      }
    });
  }

  // Create an option (standalone or belonging to a group)
  async createOption(resId: number, data: MenuItemOptionPOST) {
    return prisma.menuItemOption.create({
      data: {
        name: data.name,
        priceDelta: data.priceDelta,
        restaurantId: resId,
        menuItems: data.menuItems
          ? { connect: data.menuItems.map(id => ({ id })) }
          : undefined,
        optionGroup: data.optionGroup
          ? { connect: data.optionGroup.map(id => ({ id })) }
          : undefined,
      },
      include: {
        optionGroup: true,
      }
    });
  }

  // Update an option
  async updateOption(
    optionId: number,
    option: MenuItemOptionPUT
  ) {
    return prisma.menuItemOption.update({
      where: { id: optionId },
      data: {
        name: option.name,
        priceDelta: option.priceDelta,

        menuItems: option.menuItems
          ? normalizeRelUpdate({
            connect: option.menuItems.connect,
            disconnect: option.menuItems.disconnect
          })
          : undefined,

        optionGroup: option.optionGroup
          ? normalizeRelUpdate({
            connect: option.optionGroup.connect,
            disconnect: option.optionGroup.disconnect
          })
          : undefined
      },
      include: {
        optionGroup: true,
      }
    });
  }


  // Delete an option
  async deleteOption(optionId: number) {
    return prisma.menuItemOption.delete({
      where: { id: optionId },
    });
  }

  async getAllOptionGroups(restaurantId: number) {
    return prisma.menuItemOptionGroup.findMany({
      where: { restaurantId },
      include: {
        options: true,
        menuItems: true,
        containedItems: true,
      },
    });
  }

  async getOptionGroupById(optionGroupId: number) {
    return prisma.menuItemOptionGroup.findUnique({
      where: { id: optionGroupId },
      include: {
        menuItems: true,
        options: true,
        containedItems: true,
      },
    });
  }

  async createOptionGroup(resId: number, data: MenuItemOptionGroupPOST) {
    return prisma.menuItemOptionGroup.create({
      data: {
        name: data.name,
        required: data.required ?? false,
        restaurantId: resId, // NEW
        options: data.options
          ? { connect: data.options.map(id => ({ id })) }
          : undefined,
        menuItems: data.menuItems
          ? { connect: data.menuItems.map(id => ({ id })) }
          : undefined,
        containedItems: data.containedItems
          ? { connect: data.containedItems.map(id => ({ id })) }
          : undefined,
      },
      include: {
        options: true,
        menuItems: true,
        containedItems: true,
      },
    });
  }

  async updateOptionGroup(
    groupId: number,
    optionGroup: MenuItemOptionGroupPUT
  ) {
    return prisma.menuItemOptionGroup.update({
      where: { id: groupId },
      data: {
        name: optionGroup.name,
        required: optionGroup.required,

        // Options
        options: optionGroup.options
          ? normalizeRelUpdate({
            connect: optionGroup.options.connect,
            disconnect: optionGroup.options.disconnect
          })
          : undefined,

        // Menu items this group applies to
        menuItems: optionGroup.menuItems
          ? normalizeRelUpdate({
            connect: optionGroup.menuItems.connect,
            disconnect: optionGroup.menuItems.disconnect
          })
          : undefined,

        // Contained item relation
        containedItems: optionGroup.containedItems
          ? normalizeRelUpdate({
            connect: optionGroup.containedItems.connect,
            disconnect: optionGroup.containedItems.disconnect
          })
          : undefined
      },
      include: {
        options: true,
        menuItems: true,
        containedItems: true,
      },
    });
  }



  // Delete an option group 
  async deleteOptionGroup(groupId: number) {
    return prisma.menuItemOptionGroup.delete({
      where: { id: groupId },
    });
  }

}

