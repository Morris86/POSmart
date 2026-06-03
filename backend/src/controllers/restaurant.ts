import { Request, Response } from 'express'
import { RestaurantService } from '../services/RestaurantService';

const res_service = new RestaurantService()

export const get_all = async (req: Request, res: Response) => {

  const Restaurants = await res_service.findAll()

  return res.status(201).json(Restaurants)
};
export const create_restaurant = async (req: Request, res: Response) => {
  const {name, address} = req.body

  const alreadyExists = await res_service.findByName(name)


  if(alreadyExists.length > 0) {
    return res.status(400).json({
      code: "Name Already Takne",
      Message: `The name ${name} is already taken`
    })
  }

  const restaurant = await res_service.create({name, address, stripeId: ""})
  return res.status(201).json(restaurant)
};
export const update_restaurant = async (req: Request, res: Response) => { };
export const delete_change = async (req: Request, res: Response) => { };
