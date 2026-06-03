import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteItem } from '@/queries/items'

type CreateItemVariables = {
  route: string
  id: number
  qKey: readonly unknown[]
}

export function useDeleteItem<TInput, TResult>(
  onSuccess?: (item: TResult) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation<TResult, Error, CreateItemVariables>({
    mutationFn: async ({ route, id }) => {
      return deleteItem<TResult>(route, id)
    },
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: variables.qKey })
      onSuccess?.(response)
    },
    onError: (error) => {
      onError?.(error)
    },
  })
}
