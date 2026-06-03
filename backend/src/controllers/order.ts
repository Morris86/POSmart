import { Request, Response } from 'express'

// below is the way to import it according to website
// grepping for it said it got thrown in our generated files?
// the line errors if i import from '@prisma/client' and not the local path
// import { PrismaClient, Prisma } from '@prisma/client'

import { PrismaClient, Prisma } from "../../generated/prisma/client"

import { OrderService } from '../services/OrderService'
import { OrderPOST, OrderPUT } from '../models/order';
import { error } from 'console';
import { prisma } from '../../prisma/prisma.config';
import { TableService } from '../services/TableService';

const order_service = new OrderService();
const table_service = new TableService();


// todo - probably worth creating a helper to read and process prisma errors
// currenty returning server error for everything
// the documentation absolutely sucks at saying what functions will throw what
//
// the api reference:
// https://www.prisma.io/docs/orm/reference/prisma-client-reference#findunique
// doesn't say what gets thrown from each function
//
// and the error handling guide and error reference:
// https://www.prisma.io/docs/orm/prisma-client/debugging-and-troubleshooting/handling-exceptions-and-errors
// https://www.prisma.io/docs/orm/reference/error-reference
// don't say what functions throw the referenced errors
//
// with that in mind, i think a good goal to set would be to have a giant
// helper function to read every possible prisma error and give a decently
// useful error return
//
// correct me if i'm wrong, but it seems like nothing from the controller
// should throw an exception; we handle errors via different return values
// so it's theoreticaly possible to just calculate that?
//
// probably demolishes your branch predictor but this is javascript so like.

export const get_all = async (req: Request, res: Response) => {
    try {
        const after = req.query.after as string | undefined;
        const afterDate = after ? new Date(after) : undefined;
        const resId = get_res_id(req)
        
        // Validate the date if provided
        if (after && isNaN(afterDate!.getTime())) {
            return res.status(400).json({
                code: "InvalidDate",
                message: "Invalid date format for 'after' parameter",
            });
        }
        const orders = await order_service.findAll(resId, afterDate);
        return res.status(200).json(orders);
    } catch (err: unknown) {
        // unknown error
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        });
    }
};

export const get_order = async (req: Request, res: Response) => {
    try {
        
        const order = await order_service.findById(req.body.id);

        // nonexistent order 
        if (order === null) {
            return res.status(400).json({
                code: "BadId",
                message: "order id does not exist"
            });
        }

        return res.status(201).json(order);

    } catch (err: unknown) {
        // unknown error
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        });
    }
};

export const post_order = async (req: Request<{}, {}, OrderPOST>, res: Response) => {
    try {
        const resId = get_res_id(req)
        const order = await order_service.createOrder(req.body, resId);
        return res.status(201).json(order);
    } catch (err: unknown) {
        // unknown error
        console.log(err)
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        });
    }
};

// todo find type
// trying to type annotate `req: Request<{}, {}. OrderItem>` produced a compile
// error
// might be missing a field or something? idk what express expects the type to
// look like
// it should just be an OrderItem right? adding an OrderItemDELETE interface
// feels a litle extraneous
export const delete_order = async (req: Request, res: Response) => {
    try {

        const deletion = order_service.deleteOrder(req.body.id);
        return res.status(201).json(deletion);
    } catch (err: unknown) {
        // unknown error
        return res.status(500).json({
            code: "UnexpectedServerError",
            message: "Unexpected server error",
        });
    }
};

export const put_order = async (req: Request<{}, {}, OrderPUT>, res: Response) => {
  try {
    const resId = get_res_id(req);
    
    const originalTableId = req.body.tableId;
    
    if (req.body?.status === 'CANCELLED' || req.body?.status === 'PAID') {
      req.body.tableId = null;
    }

    const updated_order = await order_service.updateOrder(req.body, resId);

    if ((req.body?.status === 'CANCELLED' || req.body?.status === 'PAID') && originalTableId) {
      await table_service.updateTable({id: originalTableId, status: "AVAILABLE"}, resId)
    }

    return res.status(201).json(updated_order);
  } catch (err: unknown) {
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
}

const get_res_id = (req: Request) => {
  return Number(req.headers['restaurantid'])
}