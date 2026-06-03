import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteTable } from '@/queries/tables'
import { Table } from '@/Interfaces/intefaces'


export function useDeleteTable(
  onSuccess?: (table: Table) => void,
  onError?: (error: Error) => void,
  invalidate = true
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: number) => {
      return await deleteTable(id)
    },
    onSuccess: (response) => {
      if (invalidate) {
        queryClient.invalidateQueries({ queryKey: ['Tables'] })
        queryClient.invalidateQueries({ queryKey: ['Floors'] })
      }

      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
