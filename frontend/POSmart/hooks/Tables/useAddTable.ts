import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Table, TablePOST } from '@/Interfaces/intefaces'
import { addTable } from '@/queries/tables'


export function useAddTable(
  onSuccess?: (table: Table) => void,
  onError?: (error: Error) => void,
  invalidate = true
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (table: TablePOST) => {
      return await addTable(table)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['Tables'] })
      queryClient.invalidateQueries({ queryKey: ['Floors'] })

      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
