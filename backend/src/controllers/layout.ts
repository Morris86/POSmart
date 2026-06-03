import { Request, Response } from 'express'
import { TableService } from '../services/TableService';
import { TablePOST, TablePUT } from '../models/tables';

const tableService = new TableService();

export const get_all = async (req: Request, res: Response) => {
    const restaurantId = get_res_id(req)
    if (isNaN(restaurantId)) {
        res.status(400).json({ error: 'Invalid or missing restaurantId' });
        return;
    }
    const tables = await tableService.findByRestaurant(restaurantId);
    res.status(200).json(tables);
};

export const get_all_tables = async (req: Request, res: Response) => {
    const restaurantId = get_res_id(req)
    if (isNaN(restaurantId)) {
        res.status(400).json({ error: 'Invalid or missing restaurantId' });
        return;
    }
    const tables = await tableService.findTablesByRestaurant(restaurantId);
    res.status(200).json(tables);
};

export const get_change = async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid table id' });
        return;
    }
    const table = await tableService.findById(id);
    if (!table) {
        res.status(404).json({ error: 'Table not found' });
        return;
    }
    res.status(200).json(table);
};

export const post_change = async (req: Request, res: Response) => {
    const restaurantId =get_res_id(req)
    if (isNaN(restaurantId)) {
        res.status(400).json({ error: 'Invalid or missing restaurantId' });
        return;
    }
    const table = await tableService.createTable(req.body, restaurantId);
    res.status(201).json(table);
};

export const put_change = async (req: Request, res: Response) => {
    const { id } = req.body
    const restaurantId = get_res_id(req)
    const existing = await tableService.findById(id);
    if (!existing) {
        res.status(404).json({ error: 'Table not found' });
        return;
    }
    const table = await tableService.updateTable(req.body, restaurantId);
    res.status(200).json(table);
};

export const delete_change = async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid table id' });
        return;
    }
    await tableService.deleteTable(id);
    res.status(204).send();
};
export const add_floor = async (req: Request, res: Response) => {
    const restaurantId =get_res_id(req)
    if (isNaN(restaurantId)) {
        res.status(400).json({ error: 'Invalid or missing restaurantId' });
        return;
    }
    const table = await tableService.addFloor(req.body, restaurantId);
    res.status(201).json(table);
};

export const update_floor = async (req: Request, res: Response) => {
    const { id } = req.body
    const restaurantId = get_res_id(req)
    const existing = await tableService.findById(id);
    if (!existing) {
        res.status(404).json({ error: 'Table not found' });
        return;
    }
    const table = await tableService.updateFloor(req.body, restaurantId);
    res.status(200).json(table);
};

export const delete_floor = async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid table id' });
        return;
    }
    await tableService.deleteFloor(id);
    res.status(204).send();
};



const get_res_id = (req: Request) => {
    return Number(req.headers['restaurantid'])
}
