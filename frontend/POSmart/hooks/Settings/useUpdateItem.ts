import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateItem, updateItemForm } from '@/queries/items'

type CreateItemVariables<T> = {
  route: string
  item: T
  formData?: FormData
  qKey: readonly unknown[]
}


export function useUpdateItem<TInput, TResult>(
  onSuccess?: (item: TResult) => void,
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation<TResult, Error, CreateItemVariables<TInput>>({
    mutationFn: async ({ route, item, formData }) => {
      if (formData) {
        return updateItemForm<TResult>(route, formData)
      } else {
        return updateItem<TInput, TResult>(route, item)
      }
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
