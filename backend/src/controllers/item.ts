import { Request, Response } from 'express'
import { MenuItemService } from '../services/MenuItemService';
import { MenuCategoryService, menuCategoryService } from '../services/MenuCategoryService';
import {
    MenuItem,
    MenuItemPOST,
    MenuItemPUT,
    MenuCategory,
    MenuCategoryPOST,
    MenuCategoryPUT,
    updateConnections,
    MenuItemOption,
    MenuItemOptionPOST,
    MenuItemOptionPUT,
    MenuItemOptionGroupPUT,
    MenuItemOptionGroupPOST,
} from '../models/menu';
import { MenuItemOptionService } from '../services/MenuItemOptionService';
import { addObject, deleteObject, replaceObject } from '../utils/s3';
import { asyncHandler } from '../middlewares/errorHandler';

const menu_item_service = new MenuItemService();
const menu_item_option_service = new MenuItemOptionService()
const menu_category_service = new MenuCategoryService();
const bucketName = 'posmart-bucket'

export const get_all = async (req: Request, res: Response) => {
    console.log("hit")
    const restaurantId = get_res_id(req);
    console.log(get_res_id(req))
    if (isNaN(restaurantId)) {
        return res.status(400).json({
            code: "BadRestaurantId",
            message: "restaurantId must be a number",
        });
    }

    const items = await menu_item_service.getAllMenuItems(restaurantId);
    return res.status(200).json(items);
};


export const get_item = async (req: Request, res: Response) => {
    const itemId = get_query_id(req, res)

    if (isNaN(itemId)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    const order = await menu_item_service.getMenuItemById(itemId);
    if (order === null) {
        return res.status(400).json({
            code: "BadId",
            message: "id does not exist"
        });
    }
    return res.status(201).json(order);
};

export const post_item = asyncHandler(async (req: Request, res: Response) => {
    const resId = get_res_id(req)
    const key = `items/${crypto.randomUUID()}`;
    const mimetype = req.file ? req.file.mimetype : ''
    const imageUrl = await addObject(key, mimetype, req.file?.buffer);

    console.log("headers", req.headers)

    const itemData: MenuItemPOST = {
        name: req.body.name,
        price: parseFloat(req.body.price),
        categoryId: parseInt(req.body.categoryId, 10),
        description: req.body.description || "",
        optionGroups: req.body.optionGroups ? JSON.parse(req.body.optionGroups) : undefined,
        options: req.body.options ? JSON.parse(req.body.options) : undefined,
        containedGroup: req.body.containedGroup ? JSON.parse(req.body.containedGroup) : undefined,
        imageUrl: imageUrl,
    };
    const item = await menu_item_service.createMenuItem(resId, itemData);
    return res.status(201).json(item);
});

export const delete_item = asyncHandler(async (req: Request, res: Response) => {
    const resId = get_res_id(req)
    const itemId = get_query_id(req, res)
    if (isNaN(itemId)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    const item = await menu_item_service.getMenuItemById(itemId)
    if (item?.imageUrl) {
        await deleteObject(getKeyFromS3Url(item.imageUrl))
    }
    const delItem = await menu_item_service.updateMenuItem({id: itemId, isActive: false, restaurantId: resId, imageUrl: ''});

    console.log(delItem)

    return res.status(204).send();
});

export const put_item = asyncHandler(async (req: Request, res: Response) => {
    const item = await menu_item_service.getMenuItemById(parseInt(req.body.id, 10));
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "item not found"
        });
    }
    let imageUrl = item.imageUrl ? item.imageUrl : undefined
    const key = `items/${crypto.randomUUID()}`;
    if (req.file && item.imageUrl) {
        imageUrl = await replaceObject(getKeyFromS3Url(item.imageUrl), key, req.file.buffer, req.file.mimetype)
    } else if (req.file) {
        imageUrl = await addObject(key,  req.file.mimetype,req.file.buffer);
    }
    const itemData: MenuItemPUT = {
        id: item.id,
        restaurantId: item.restaurantId,
        name: req.body.name,
        price: req.body.price ? parseFloat(req.body.price) : undefined,
        categoryId: req.body.categoryId ? parseInt(req.body.categoryId, 10) : undefined,
        description: req.body.description,
        optionGroups: req.body.optionGroups ? JSON.parse(req.body.optionGroups) : undefined,
        options: req.body.options ? JSON.parse(req.body.options) : undefined,
        containedGroup: req.body.containedGroup ? JSON.parse(req.body.containedGroup) : undefined,
        imageUrl: imageUrl,
    };
    const updatedItem = await menu_item_service.updateMenuItem(itemData)
    return res.status(202).json(updatedItem);
});

export const get_all_subitems = async (req: Request, res: Response) => {
    const resId = get_res_id(req)
    if (isNaN(resId)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "restaurantId query param is required and must be a number",
        });
    }

    const options = await menu_item_option_service.getAllOptions(resId)
    return res.status(200).json(options)
}

export const get_subitem = async (req: Request<{}, {}, MenuItemOption>, res: Response) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    const item = await menu_item_option_service.getOptionById(id)
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "option not found"
        });
    }
    return res.status(200).json(item)
};

export const post_subitem = async (req: Request<{}, {}, MenuItemOptionPOST>, res: Response) => {
    const resId = get_res_id(req)

    const item = await menu_item_option_service.createOption(resId, req.body)
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "option not found"
        });
    }
    return res.status(200).json(item)
};

export const delete_subitem = async (req: Request, res: Response) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    await menu_item_option_service.deleteOption(id)
    return res.status(204).send()
};

export const put_subitem = async (req: Request<{}, {}, MenuItemOptionPUT>, res: Response) => {
    const item = await menu_item_option_service.getOptionById(req.body.id)
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "option not found"
        });
    }
    const updatedSubItem = await menu_item_option_service.updateOption(req.body.id, req.body)
    return res.status(200).json(updatedSubItem)
};

export const get_all_subgroups = async (req: Request, res: Response) => {
    console.log("first")
    const resId = get_res_id(req)
    if (isNaN(resId)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "restaurantId query param is required and must be a number",
        });
    }

    const optionGroups = await menu_item_option_service.getAllOptionGroups(resId)
    return res.status(200).json(optionGroups)
}

export const get_subgroup = async (req: Request, res: Response) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    const optionGroup = menu_item_option_service.getOptionGroupById(id)
    if (!optionGroup) {
        return res.status(400).json({
            code: "BadRequest",
            message: "No option group with giving id",
        });
    }
    return res.status(200).json(optionGroup)
}

export const post_subgroup = async (req: Request<{}, {}, MenuItemOptionGroupPOST>, res: Response) => {
    const resId = get_res_id(req)

    const item = await menu_item_option_service.createOptionGroup(resId, req.body)
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "option not found"
        });
    }
    return res.status(200).json(item)
};
export const put_subgroup = async (req: Request<{}, {}, MenuItemOptionGroupPUT>, res: Response) => {
    const item = await menu_item_option_service.getOptionGroupById(req.body.id)
    if (!item) {
        return res.status(404).json({
            code: "NotFound",
            message: "option not found"
        });
    }
    const updSubGroup = await menu_item_option_service.updateOptionGroup(item.id, req.body)
    return res.status(200).json(updSubGroup)
};

export const delete_subgroup = async (req: Request, res: Response) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    await menu_item_option_service.deleteOptionGroup(id)
    return res.status(204).send()
};

export const getNavItems = async (req: Request, res: Response) => {
    console.log("test")
    const restaurantId = Number(req.headers['restaurantid']);
    if (isNaN(restaurantId)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "restaurantId query param is required and must be a number",
        });
    }

    const categories =
        await menu_category_service.getCategoriesByRestaurant(restaurantId);

    return res.status(200).json(categories);
};

export const getNavItemById = async (
    req: Request<{ id: string }>,
    res: Response
) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }

    const category = await menu_category_service.getCategoryById(id);

    if (!category) {
        return res.status(404).json({
            code: "NotFound",
            message: "category does not exist",
        });
    }

    return res.status(200).json(category);
};



export const post_navitem = async (req: Request<{}, {}, MenuCategoryPOST>, res: Response) => {
    const resId = get_res_id(req)

    const { name } = req.body;
    const restaurantId = get_res_id(req)

    if (!name || !restaurantId) {
        return res.status(400).json({
            code: "BadRequest",
            message: "name and restaurantId are required",
        });
    }

    const category = await menu_category_service.createCategory(resId, req.body);
    return res.status(201).json(category);
};

export const delete_navitem = async (req: Request<{}, {}, MenuCategory>, res: Response) => {
    const id = get_query_id(req, res)
    if (isNaN(id)) {
        return res.status(400).json({
            code: "BadRequest",
            message: "query param was wrong",
        });
    }
    await menu_category_service.deleteCategory(id);
    return res.status(204).send();
};

export const put_navitem = async (req: Request<{}, {}, MenuCategoryPUT>, res: Response) => {
    const { id } = req.body;
    const restaurantId = Number(req.headers['restaurantid']);
    const menuItems = req.body.menuItems

    // look up category by id and restaurantID
    const categories = await menu_category_service.getCategoriesByRestaurant(restaurantId);
    const currentCategory = categories.find(c => c.id === id);
    if (!currentCategory) {
        return res.status(404).json({
            code: "NotFound",
            message: "category not found",
        });
    }

    const updated = await menu_category_service.updateCategory(currentCategory.id, {
        name: req.body.name,
        menuItems: req.body.menuItems,
    });
    return res.status(200).json(updated);
};

const get_res_id = (req: Request) => {
    return Number(req.headers['restaurantid'])
}

const get_query_id = (req: Request, res: Response) => {
    return Number(req.params.id)
}

export function getKeyFromS3Url(url: string): string {
    const parsed = new URL(url);
    return decodeURIComponent(parsed.pathname.slice(1));
}