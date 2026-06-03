import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteFloor } from '@/queries/tables'
import { Floor } from '@/Interfaces/intefaces'


export function useDeleteFloor(
  onSuccess?: (floor: Floor) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      return await deleteFloor(id)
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
