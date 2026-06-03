import { MenuCategoryPOST, MenuCategoryPUT, MenuItem, MenuItemOption, MenuItemOptionGroup, MenuItemOptionGroupPost, MenuItemOptionGroupPut, MenuItemOptionPost, MenuItemOptionPut, MenuItemPOST, MenuItemPUT, OrderPOST } from "@/Interfaces/intefaces";
import api from "../api";
import { MenuCategory } from "@/Interfaces/intefaces";
import { useQuery } from "@tanstack/react-query";
import { getResId, getToken } from "@/util/Users/userUtils";

const baseRoute = '/item'

const restaurantId = async () => {
  const resId = await getResId()
  if (resId) {
    return resId
  } else {
    return '-1'
  }
}

const allItems = async (): Promise<MenuItem[]> => {
  let [response, popularity, combos] = await Promise.all([
    api.get<MenuItem[]>(baseRoute + '/all', { 'restaurantId': await restaurantId() }),
    api.get<any[]>('/analytics' + baseRoute + 's/popularity', { 'restaurantId': await restaurantId() }),
    api.get<any[]>('/analytics/options/combinations', { 'restaurantId': await restaurantId() }),
  ]);

  if (!response) throw new Error('Network response was not ok');

  // Build lookup maps
  const popularityMap = new Map(popularity.map(p => [p.id, p.timesOrdered]));
  const combosMap = new Map(combos.map((c) => {
    console.log(c.combinations);
    return [c.menuItemId, c.combinations]
  }));

  response = response.map(item => ({
    ...item,
    timesOrdered: popularityMap.get(item.id) ?? 0,
    popularCombos: combosMap.get(item.id) ?? [],
  }));

  response = response.sort((a,b) => (b.timesOrdered ?? 0) - (a.timesOrdered ?? 0))

  return response
};


interface ProcessedMenuData {
  menuItems: MenuItem[];
  menuCategories: MenuCategory[];
  menuOptionGroups: MenuItemOptionGroup[];
}

/**
 * Helper function to normalize and separate the data into distinct categories, items, and option groups.
 * This is necessary if since the  backend returns a deeply nested/redundant structure.
 */
const processMenuItems = (items: MenuItem[]): ProcessedMenuData => {
  const categories = new Map<number, MenuCategory>();
  const optionGroups = new Map<number, MenuItemOptionGroup>();

  // Use a deep clone or map carefully if option groups link back to full menu items to prevent infinite loops
  categories.set(0, { id: 0, name: "All", menuItems: [] })
  const processedItems: MenuItem[] = items.map(item => {
    // 1. Extract Categories
    if (item.category && !categories.has(item.category.id)) {
      categories.set(item.category.id, item.category);
    }

    // 2. Extract Option Groups if present
    if (item.optionGroups) {
      item.optionGroups.forEach(group => {
        if (!optionGroups.has(group.id)) {
          // Store the group structure but clean up nested data within the group
          const cleanedGroup: MenuItemOptionGroup = {
            ...group,
            // Ensure nested items/groups don't create circular references 
            // by only keeping the structure relevant to the group definition
            containedItems: group.containedItems?.map(ci => ({
              id: ci.id,
              name: ci.name,
              price: ci.price,
              categoryId: ci.categoryId,
              category: ci.category,
              description: ci.description,
              imageUrl: ci.imageUrl,
            })),
            options: group.options?.map(opt => ({
              id: opt.id,
              name: opt.name,
              priceDelta: opt.priceDelta,
            }))
          };
          optionGroups.set(group.id, cleanedGroup);
        }
      });
    }

    // 3. Return a cleaned menu item object for the main list
    const cleanItem: MenuItem = {
      ...item,
      // Remove the deeply nested category object from the item itself to match your desired structure
      // In a real application, you might also clean up the optionGroups array here
      // to just store references (IDs) if that's how your interfaces are designed.
    };

    return cleanItem;
  });

  return {
    menuItems: processedItems,
    menuCategories: Array.from(categories.values()),
    menuOptionGroups: Array.from(optionGroups.values()),
  };
};


export const useAllItems = () => {
  // Explicitly tell useQuery that the 'data' it manages internally is ProcessedMenuData
  const {
    data: processedData, // Rename data immediately for clarity
    error,
    isLoading
  } = useQuery<MenuItem[], Error, ProcessedMenuData>({ // Add ProcessedMenuData as the final generic argument
    queryKey: ["Items"],
    queryFn: () => allItems(),
    // The select function now correctly matches the output type of the hook
    select: (data) => processMenuItems(data),
  });

  // The 'processedData' variable is now correctly typed as ProcessedMenuData
  // and we can access its properties safely.

  return {
    items: processedData?.menuItems ?? [],
    categories: processedData?.menuCategories ?? [],
    optionGroups: processedData?.menuOptionGroups ?? [],
    isLoading,
    error,
  };
};


/**
 * Helper http method that gets all items from backend '/item/navItem' baseRoute
 * @returns a list of categories
 */
export const categoriesByResId = async (): Promise<MenuCategory[]> => {
  const response = await api.get<MenuCategory[]>(baseRoute + '/navItem', { 'restaurantId': await restaurantId() }, {})

  if (!response) {
    throw Error('No data in response from /item/navItem GET endpoint')
  }

  return response
}

/**
 * Query that uses categoriesByResId helper method, will autmatically update,
 * sets loading and error states for me.
 * @returns a list of categories
 */
export const useAllCategories = () => {
  const { data, error, isLoading } = useQuery<MenuCategory[]>({
    queryKey: ["Categories"],
    queryFn: () => categoriesByResId(),
    staleTime: 0
  })
  return {
    categories: data ?? [],
    isLoading,
    error
  }
}

// need to assign option groups to restaurant first
export const allOptionGroups = async (): Promise<MenuItemOptionGroup[]> => {
  const resp = await api.get<MenuItemOptionGroup[]>(baseRoute + '/subgroup', { 'restaurantId': await restaurantId() }, {})

  if (!resp) {
    throw Error('No data in resp')
  }

  return resp
}

// need to assign option groups to restaurant first
export const useAllOptionGroups = () => {
  const { data, error, isLoading } = useQuery<MenuItemOptionGroup[]>({
    queryKey: ["OptionGroups"],
    queryFn: () => allOptionGroups(),
    staleTime: 0
  })
  return {
    optionGroups: data ?? [],
    isLoading,
    error
  }
}

export const allOptions = async (): Promise<MenuItemOption[]> => {
  const resp = await api.get<MenuItemOption[]>(baseRoute + '/subitem', { 'restaurantId': await restaurantId() })

  if (!resp) {
    throw Error('no data in resp')
  }
  return resp
}

export const useAllOptions = () => {
  const { data, error, isLoading } = useQuery<MenuItemOption[]>({
    queryKey: ['Options'],
    queryFn: () => allOptions(),
    staleTime: 0
  })
  return {
    options: data ?? [],
    isLoading,
    error
  }
}

/**
 * Helper http method that gets all items from backend '/item/' baseRoute
 * @returns a specified MenuItem
 */
export const itemById = async (item: number): Promise<MenuItem> => {
  const response = await api.get<MenuItem>(`${baseRoute}/${item}`)

  if (!response) {
    throw Error('No data in response from /item/ GET endpoint')
  }

  return response
}

/**
 * Query that uses itemById helper method, will autmatically update,
 * sets loading and error states for me.
 * @returns a specified MenuItem
 */
export const getItem = (item: number) => {
  const { data, error, isLoading } = useQuery<MenuItem>({
    queryKey: ["item", item],
    queryFn: () => itemById(item),
    staleTime: 1000 * 60 * 5
  })
  return {
    item: data ?? {},
    isLoading,
    error
  }
}

/**
 * generic funciton that makes a post to the item route with a defined subclass of that (item or subitem or navitem)
 * @param item MenuItemPOST object
 * @returns the created MenuItem
 */
export const addItem = async <T, R>(route: string, item: T): Promise<R> => {
  const response = await api.post<R>(baseRoute + '/' + route, { 'restaurantId': await restaurantId() }, item)

  if (!response) {
    throw Error('No data in response from /item/ POST endpoint')
  }

  return response
}

/**
 * generic funciton that makes a post to the item route with a defined subclass of that (item or subitem or navitem)
 * @param item MenuItemPOST object
 * @returns the created MenuItem
 */
export const addItemForm = async <R>(route: string, item: FormData): Promise<R> => {
  const response = await api.postMultipart<R>(baseRoute + '/' + route, { 'restaurantId': await restaurantId() }, item)

  if (!response) {
    throw Error('No data in response from /item/ POST endpoint')
  }

  return response
}

/**
 * generic funciton that makes a put to the item route with a defined subclass of that (item or subitem or navitem)
 * @param item MenuItemPUT object
 * @returns the updated MenuItem
 */
export const updateItem = async <T, R>(route: string, item: T): Promise<R> => {
  const response = await api.put<R>(baseRoute + '/' + route, { 'restaurantId': await restaurantId() }, item)

  if (!response) {
    throw Error('No data in response from /item/ POST endpoint')
  }

  return response
}

/**
 * generic funciton that makes a put to the item route with a defined subclass of that (item or subitem or navitem)
 * @param item MenuItemPUT object
 * @returns the updated MenuItem
 */
export const updateItemForm = async <R>(route: string, item: FormData): Promise<R> => {
  const response = await api.putMultipart<R>(baseRoute + '/' + route, { 'restaurantId': await restaurantId() }, item)

  if (!response) {
    throw Error('No data in response from /item/ POST endpoint')
  }

  return response
}

/**
 * generic funciton that makes a delete to the item route with a defined subclass of that (item or subitem or navitem)
 * @param item id of item
 * @returns the deleted menuItem
 */
export const deleteItem = async <T>(route: string, item: number): Promise<T> => {
  const response = await api.deleter<T>(`${baseRoute}${route}/${item}`, { 'restaurantId': await restaurantId() },)

  if (!response) {
    throw Error("Failed to delete item")
  }

  return response
}