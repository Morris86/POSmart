import {
  createMenuItemFormData,
  updateMenuItemFormData,
  createMenuCategory,
  updateMenuCategory,
  createMenuOption,
  updateMenuOption,
  createMenuOptionGroup,
  updateMenuOptionGroup,
} from "@/util/Settings/menuCustomization"

import {
  MenuItem,
  MenuCategory,
  MenuItemOption,
  MenuItemOptionGroup,
} from "@/Interfaces/intefaces"

const id = (id: number) => ({ id } as any)

describe("menuCustomization – create + update + edge cases", () => {

  /* ======================== MenuItem ======================== */

  describe("MenuItem", () => {
    const base: MenuItem = {
      id: 1,
      name: "Burger",
      description: "Desc",
      price: 10,
      categoryId: 1,
      category: {} as any,
      optionGroups: [id(1), id(2)],
      options: [id(3)],
      containedGroups: [id(4)],
    }

    it("createMenuItem (POST)", () => {
      const result = createMenuItemFormData(base)

      expect(result.get("name")).toBe("Burger")
      expect(result.get("description")).toBe("Desc")
      expect(result.get("price")).toBe("10")
      expect(result.get("categoryId")).toBe("1")
      expect(result.get("id")).toBe("-1")
      expect(JSON.parse(result.get("optionGroups") as string)).toEqual([1, 2])
      expect(JSON.parse(result.get("options") as string)).toEqual([3])
      expect(JSON.parse(result.get("containedGroup") as string)).toEqual([4])
    })

    it("createMenuItem – no image appended when imageUri omitted", () => {
      const result = createMenuItemFormData(base)

      expect(result.get("image")).toBeNull()
    })

    // Image appending cannot be meaningfully tested in Jest — FormData coerces the
    // React Native file object (uri/name/type) to "[object Object]" since it isn't
    // a real Blob. Image upload behaviour is covered by E2E/integration tests.
    it("createMenuItem – returns FormData instance", () => {
      const result = createMenuItemFormData(base, "file:///photos/burger.jpg")
      expect(result).toBeInstanceOf(FormData)
    })

    it("updateMenuItem – no changes only sends id", () => {
      const result = updateMenuItemFormData({ oldItem: base, newItem: base })

      expect(result.get("id")).toBe("1")
      expect(result.get("name")).toBeNull()
      expect(result.get("description")).toBeNull()
      expect(result.get("price")).toBeNull()
      expect(result.get("categoryId")).toBeNull()
      expect(result.get("optionGroups")).toBeNull()
      expect(result.get("options")).toBeNull()
      expect(result.get("containedGroup")).toBeNull()
    })

    it("updateMenuItem – scalar field changes", () => {
      const result = updateMenuItemFormData({
        oldItem: base,
        newItem: { ...base, name: "Veggie Burger", price: 12 },
      })

      expect(result.get("name")).toBe("Veggie Burger")
      expect(result.get("price")).toBe("12")
      expect(result.get("description")).toBeNull()
      expect(result.get("categoryId")).toBeNull()
    })

    it("updateMenuItem – add many", () => {
      const result = updateMenuItemFormData({
        oldItem: base,
        newItem: { ...base, optionGroups: [id(1), id(2), id(5), id(6)] },
      })

      expect(JSON.parse(result.get("optionGroups") as string)).toEqual({
        connect: [5, 6],
        disconnect: [],
      })
    })

    it("updateMenuItem – remove many", () => {
      const result = updateMenuItemFormData({
        oldItem: base,
        newItem: { ...base, optionGroups: [id(2)] },
      })

      expect(JSON.parse(result.get("optionGroups") as string)).toEqual({
        connect: [],
        disconnect: [1],
      })
    })

    it("updateMenuItem – add + remove", () => {
      const result = updateMenuItemFormData({
        oldItem: base,
        newItem: { ...base, optionGroups: [id(2), id(9)] },
      })

      expect(JSON.parse(result.get("optionGroups") as string)).toEqual({
        connect: [9],
        disconnect: [1],
      })
    })
  })

  /* ======================== MenuCategory ======================== */

  describe("MenuCategory", () => {
    const base: MenuCategory = {
      id: 1,
      name: "Drinks",
      menuItems: [id(1), id(2)],
    }

    it("createMenuCategory (POST)", () => {
      const result = createMenuCategory(base)

      expect(result).toEqual({
        name: "Drinks",
        menuItems: [1, 2],
      })
    })

    it("updateMenuCategory – no changes", () => {
      const result = updateMenuCategory({ oldItem: base, newItem: base })

      expect(result.menuItems).toBeUndefined()
    })

    it("updateMenuCategory – add + delete", () => {
      const result = updateMenuCategory({
        oldItem: base,
        newItem: { ...base, menuItems: [id(2), id(3)] },
      })

      expect(result.menuItems).toEqual({
        connect: [3],
        disconnect: [1],
      })
    })
  })

  /* ======================== MenuItemOption ======================== */

  describe("MenuItemOption", () => {
    const base: MenuItemOption = {
      id: 1,
      name: "Cheese",
      priceDelta: 2,
      optionGroup: [id(2)],
    }

    it("createMenuOption (POST)", () => {
      const result = createMenuOption(base)

      expect(result).toEqual({
        name: "Cheese",
        priceDelta: 2,
        optionGroup: [2],
      })
    })

    it("updateMenuOption – remove all", () => {
      const result = updateMenuOption({
        oldItem: base,
        newItem: { ...base, optionGroup: [] },
      })

      expect(result.optionGroup).toEqual({
        connect: [],
        disconnect: [2],
      })
    })

    it("updateMenuOption – no-op", () => {
      const result = updateMenuOption({ oldItem: base, newItem: base })

      expect(result.optionGroup).toBeUndefined()
    })
  })

  /* ======================== MenuItemOptionGroup ======================== */

  describe("MenuItemOptionGroup", () => {
    const base: MenuItemOptionGroup = {
      id: 1,
      name: "Sides",
      required: false,
      multiple: true,
      options: [id(1), id(2)],
      menuItems: [id(3)],
      containedItems: [id(4)],
    }

    it("createMenuOptionGroup (POST)", () => {
      const result = createMenuOptionGroup(base)

      expect(result).toEqual({
        name: "Sides",
        required: false,
        multiple: true,
        options: [1, 2],
        menuItems: [3],
        containedItems: [4],
      })
    })

    it("updateMenuOptionGroup – add + remove everywhere", () => {
      const result = updateMenuOptionGroup({
        oldItem: base,
        newItem: {
          ...base,
          options: [id(2), id(5)],
          menuItems: [],
          containedItems: [id(6)],
        },
      })

      expect(result.options).toEqual({
        connect: [5],
        disconnect: [1],
      })

      expect(result.menuItems).toEqual({
        connect: [],
        disconnect: [3],
      })

      expect(result.containedItems).toEqual({
        connect: [6],
        disconnect: [4],
      })
    })

    it("updateMenuOptionGroup – no changes", () => {
      const result = updateMenuOptionGroup({ oldItem: base, newItem: base })

      expect(result.options).toBeUndefined()
      expect(result.menuItems).toBeUndefined()
      expect(result.containedItems).toBeUndefined()
    })
  })
})