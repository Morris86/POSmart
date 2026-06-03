import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addOrder } from '@/queries/Orders'
import { Floor, FloorPOST } from '@/Interfaces/intefaces'
import { addFloor } from '@/queries/tables'


export function useAddFloor(
  onSuccess?: (floor: Floor) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (floor: FloorPOST) => {
      return await addFloor(floor)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['Floors'] })
      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
