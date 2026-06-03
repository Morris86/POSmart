import {
  MenuCategory, MenuCategoryPOST, MenuCategoryPUT, MenuItem,
  MenuItemOption, MenuItemOptionGroup, MenuItemOptionGroupPost,
  MenuItemOptionGroupPut, MenuItemOptionPost, MenuItemOptionPut,
  MenuItemPOST, MenuItemPUT, updateConnections
} from "@/Interfaces/intefaces";
import { findDifference } from "./differenceFinder";

type params<T> = {
  oldItem: T
  newItem: T
}

const extractIds = <T extends { id: number }>(obj?: T[]) => {
  if (obj)
    return obj.map(o => o.id);
  return []
};

const hasConnections = (c?: updateConnections) =>
  !!c && (c.connect.length > 0 || c.disconnect.length > 0)

const nonEmptyArray = <T>(arr?: T[]) =>
  arr && arr.length > 0 ? arr : undefined

const getDiff = <T extends { id: number }>(oldArr?: T[], newArr?: T[]) => {
  return newArr ? findDifference(
    extractIds(oldArr),
    extractIds(newArr)
  )
    : undefined
}

export const createMenuItemFormData = (newItem: MenuItem, imageUri?: string): FormData => {
  const formData = new FormData();
  
  // Basic fields
  formData.append("name", newItem.name);
  formData.append("price", String(newItem.price));
  formData.append("categoryId", String(newItem.categoryId));
  formData.append("description", newItem.description || "");
  formData.append("id", "-1");
  
  // Arrays - stringify the IDs
  const containedGroupIds = nonEmptyArray(extractIds(newItem.containedGroups));
  if(containedGroupIds)
    formData.append("containedGroup", JSON.stringify(containedGroupIds));
  
  const optionGroupIds = nonEmptyArray(extractIds(newItem.optionGroups));
  if(optionGroupIds)
    formData.append("optionGroups", JSON.stringify(optionGroupIds || undefined));
  
  const optionIds = nonEmptyArray(extractIds(newItem.options));
  if(optionIds)
    formData.append("options", JSON.stringify(optionIds || undefined));
  
  // Image - React Native format
  if (imageUri) {
    const filename = imageUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    
    formData.append("image", {
      uri: imageUri,
      name: filename,
      type: type,
    } as any);
  }
  
  return formData;
};

export const updateMenuItemFormData = ({ oldItem, newItem }: params<MenuItem>, imageUri?: string): FormData => {
  const formData = new FormData();
  
  // Always include ID for updates
  formData.append("id", String(oldItem.id));
  
  // Only include changed fields
  if (newItem.name !== oldItem.name) {
    formData.append("name", newItem.name);
  }
  
  if (newItem.description !== oldItem.description) {
    formData.append("description", newItem.description || "");
  }
  
  if (newItem.price !== oldItem.price) {
    formData.append("price", String(newItem.price));
  }
  
  if (newItem.categoryId !== oldItem.categoryId) {
    formData.append("categoryId", String(newItem.categoryId));
  }
  
  // Handle relationship diffs
  const cont = getDiff(oldItem.containedGroups, newItem.containedGroups);
  if (hasConnections(cont)) {
    formData.append("containedGroup", JSON.stringify(cont));
  }
  
  const optGroups = getDiff(oldItem.optionGroups, newItem.optionGroups);
  if (hasConnections(optGroups)) {
    formData.append("optionGroups", JSON.stringify(optGroups));
  }
  
  const options = getDiff(oldItem.options, newItem.options);
  if (hasConnections(options)) {
    formData.append("options", JSON.stringify(options));
  }
  
  // Image - React Native format
  if (imageUri) {
    const filename = imageUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';
    
    formData.append("image", {
      uri: imageUri,
      name: filename,
      type: type,
    } as any);
  }
  return formData;
};

export const createMenuCategory = (newItem: MenuCategory): MenuCategoryPOST => {
  let retItem: MenuCategoryPOST = {
    name: newItem.name,
    menuItems: nonEmptyArray(extractIds(newItem.menuItems))
  }

  return retItem
};

export const updateMenuCategory = ({ oldItem, newItem }: params<MenuCategory>): MenuCategoryPUT => {

  const menuItems = getDiff(oldItem.menuItems, newItem.menuItems)

  let retItem: MenuCategoryPUT = {
    id: oldItem.id,
    name: newItem.name,
    menuItems: hasConnections(menuItems) ? menuItems : undefined,
  }

  return retItem

};

export const createMenuOption = (newItem: MenuItemOption): MenuItemOptionPost => {

  let retItem: MenuItemOptionPost = {
    name: newItem.name,
    priceDelta: newItem.priceDelta,
    optionGroup: nonEmptyArray(extractIds(newItem.optionGroup)),
  }

  return retItem
};

export const updateMenuOption = ({ oldItem, newItem }: params<MenuItemOption>): MenuItemOptionPut => {
  let optionGroups = getDiff(oldItem.optionGroup, newItem.optionGroup)

  let retItem: MenuItemOptionPut = {
    id: oldItem.id,
    name: newItem.name,
    priceDelta: newItem.priceDelta,
    optionGroup: optionGroups,
  }

  return retItem
};

export const createMenuOptionGroup = (newItem: MenuItemOptionGroup): MenuItemOptionGroupPost => {

  let retItem: MenuItemOptionGroupPost = {
    name: newItem.name,
    required: newItem.required,
    multiple: newItem.multiple,
    options: nonEmptyArray(extractIds(newItem.options)),
    containedItems: nonEmptyArray(extractIds(newItem.containedItems)),
    menuItems: nonEmptyArray(extractIds(newItem.menuItems)),
  }

  return retItem
};

export const updateMenuOptionGroup = ({ oldItem, newItem }: params<MenuItemOptionGroup>): MenuItemOptionGroupPut => {
  let menuItems = getDiff(oldItem.menuItems, newItem.menuItems)
  let opt = getDiff(oldItem.options, newItem.options)
  let cont = getDiff(oldItem.containedItems, newItem.containedItems)

  let retItem: MenuItemOptionGroupPut = {
    name: newItem.name,
    required: newItem.required,
    multiple: newItem.multiple,
    options: opt,
    containedItems: cont,
    menuItems: menuItems,
    id: newItem.id
  }

  return retItem
};