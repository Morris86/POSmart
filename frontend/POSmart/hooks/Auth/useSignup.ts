import { useMutation, useQueryClient } from '@tanstack/react-query'
import { signUp } from '@/queries/Users'
import { signinUser } from '@/Interfaces/intefaces'



export function useSignup(
  onError?: (error: Error) => void
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (signupForm: signinUser) => {
      return await signUp(signupForm)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
