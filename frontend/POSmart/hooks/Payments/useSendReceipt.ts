import { useMutation } from '@tanstack/react-query'
import { sendReceipt as sendReceiptRequest } from '@/queries/Stripe'
import { receiptStuff } from '@/Interfaces/intefaces'

export function useSendReceipt() {
  return useMutation({
    mutationFn: async ({
      paymentIntentId,
      email,
      order,
      total,
      tip,
      tax

    }: receiptStuff) => {
      return await sendReceiptRequest({paymentIntentId, email, order, total, tip, tax})
    },
  })
}
