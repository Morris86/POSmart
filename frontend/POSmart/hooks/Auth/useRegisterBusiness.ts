import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createRestaurant } from '@/queries/restaurants'

export function useRegister(
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (businesssForm: {name: string, address: string}) => {
      return await createRestaurant(businesssForm)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['Restaurants'] })
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
