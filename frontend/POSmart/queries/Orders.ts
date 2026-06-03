import api from "@/api"
import { Order, OrderPOST, OrderPUT, OrderStatus } from "@/Interfaces/intefaces"
import { getResId, getUser } from "@/util/Users/userUtils"
import { useQuery } from "@tanstack/react-query"

const route = '/order'

const restaurantId = async () => {
  const resId = await getResId()
  if (resId) {
    return resId
  } else {
    return '-1'
  }
}

const serverId = async () => {
  const serverId = await getUser().then(token => token.id)
  if(serverId)
    return serverId
  else
    return null

}

export const addOrder = async (order: OrderPOST): Promise<Order> => {
  const orderObj: OrderPOST = {...order, serverId: await serverId()}
  const response = await api.post<Order>(route + '/', {"restaurantId": await restaurantId()}, orderObj)

  if (!response) {
    throw Error("No Order in response")
  }

  return response
}

export const holdOrder = async (order: OrderPUT, status: OrderStatus): Promise<Order> => {
  order.items?.map((item) => {
    if (item.status === 'OPEN')
      item.status = status
    }
  )
  const response = await api.put<Order>(route + '/', {"restaurantId": await restaurantId()}, order)

  if (!response) {
    throw Error("No Order in response")
  }

  return response
}

/**
 * Helper http method that gets all items from backend '/item/navItem' route
 * @returns a list of categories
 */
export const ordersByResId = async (time?: Date): Promise<Order[]> => {
  let response
  if(time)
    response = await api.get<Order[]>(route + `?after=${encodeURIComponent(time.toISOString())}`, {"restaurantId": await restaurantId()}, {})
  else
    response = await api.get<Order[]>(route + '/', {"restaurantId": await restaurantId()})

  if(!response) {
    throw Error('No data in response from /order/all GET endpoint')
  }

  return response
}

/**
 * Query that uses ordersByResId helper method, will autmatically update,
 * sets loading and error states for me.
 * @returns a list of orders from db
 */
export const getOrders = (time: Date) => {
  const {data, error, isLoading} = useQuery<Order[]>({
    queryKey: ["Orders"],
    queryFn: () => ordersByResId(time),
    staleTime: 0
  })
  return {
    orders: data ?? [],
    isLoading,
    error
  }
} 
