import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Table, TablePUT } from '@/Interfaces/intefaces'
import { updateTable } from '@/queries/tables'


export function useUpdateTable(
  onSuccess?: (table: Table) => void,
  onError?: (error: Error) => void,
  invalidate = true
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (table: TablePUT) => {
      console.log(table)
      return await updateTable(table)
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
