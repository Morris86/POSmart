import { updateConnections } from "@/Interfaces/intefaces"

/**
 * This helper funtion takes in two arrays and determines what the difference is
 * In this context, missing items will be sorted into a disconnect array
 * and added items will be sorted into a connect array
 * items that have not been changed will remain untouched
 * 
 * @param oldItems - the items that were originally in the menu item
 * @param newItems - the new things in the menu item
 * 
 * @returns connect and disconnect - two arrays, whats new and whats being removed
 * 
 */
export function findDifference(oldItems: number[], newItems: number[]): updateConnections | undefined {
  const oldItemsSet: Set<number> = new Set<number>(oldItems)
  const newItemsSet: Set<number> = new Set<number>(newItems)

  const connect = newItems.filter(v => !oldItemsSet.has(v))
  const disconnect = oldItems.filter(v => !newItemsSet.has(v))

  if(connect.length == 0 && disconnect.length == 0) {
    return undefined
  }

  return { connect, disconnect }
}