import { useMutation, useQueryClient } from '@tanstack/react-query'
import { User, userPUT } from '@/Interfaces/intefaces'
import { updateUser } from '@/queries/Users'


export function useUpdateUser(
  onSuccess?: (user: User) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (user: userPUT) => {
      return await updateUser(user)
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['Users'] })
      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
