import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Floor, FloorPOST, FloorPUT } from '@/Interfaces/intefaces'
import { addFloor, updateFloor } from '@/queries/tables'


export function useUpdateFloor(
  onSuccess?: (floor: Floor) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (floor: FloorPUT) => {
      return await updateFloor(floor)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['Floors'] })
      queryClient.invalidateQueries({ queryKey: ['Tables'] })

      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
