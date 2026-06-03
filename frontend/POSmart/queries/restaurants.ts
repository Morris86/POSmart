import api from "@/api"
import { Restaurant } from "@/Interfaces/intefaces"
import { useQuery } from "@tanstack/react-query"

const baseRoute = "/restaurant"

/**
 * Helper http method that gets all items from backend '/item/navItem' baseRoute
 * @returns a list of categories
 */
export const all_restaurants = async (): Promise<Restaurant[]> => {
  const response = await api.get<Restaurant[]>(baseRoute + '/', {}, {})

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
export const useAllRest = () => {
  const { data, error, isLoading } = useQuery<Restaurant[]>({
    queryKey: ["Restaurants"],
    queryFn: () => all_restaurants(),
    staleTime: 0
  })
  return {
    Restaurants: data ?? [],
    isLoading,
    error
  }
}

export const createRestaurant = async (res: {name: string, address: string}): Promise<Restaurant> => {
  const Restaurant: Restaurant = await api.post<Restaurant>(baseRoute + '/res', {}, res)

  if(!Restaurant) {
    throw Error('No data in response from /item/navItem GET endpoint')
  }

  return Restaurant

  
}