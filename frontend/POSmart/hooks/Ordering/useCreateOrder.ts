import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addOrder } from '@/queries/Orders'
import { OrderPOST, Order } from '@/Interfaces/intefaces'


export function useCreateOrder(
  onSuccess?: (order: Order) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (order: OrderPOST) => {
      return await addOrder(order)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['Orders'] })
      queryClient.invalidateQueries({ queryKey: ['Tables'] })
      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
