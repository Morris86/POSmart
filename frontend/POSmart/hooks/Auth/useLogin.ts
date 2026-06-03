import { useMutation, useQueryClient } from '@tanstack/react-query'
import { login } from '@/queries/Users'
import { userObj } from '@/Interfaces/intefaces'



export function useLogin(
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (loginForm: userObj) => {
      return await login(loginForm)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
