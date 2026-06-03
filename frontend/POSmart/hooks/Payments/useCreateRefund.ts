import { useMutation } from '@tanstack/react-query'
import { create_refund } from '@/queries/Stripe'
import {  } from '@/Interfaces/intefaces'


export function useCreateRefund(
  onSuccess?: (resp: any) => void,
  onError?: (error: Error) => void
) {

  return useMutation({
    mutationFn: async (pId: string) => {
      return await create_refund(pId)
    },
    onSuccess: (response) => {
      onSuccess?.(response)
    },
    onError: (error: Error) => {
      onError?.(error)
    },
  })
}
