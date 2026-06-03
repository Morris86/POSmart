import { Order, OrderPUT, OrderStatus } from "@/Interfaces/intefaces";
import { holdOrder } from "@/queries/Orders";
import { useMutation, useQueryClient } from "@tanstack/react-query";



type UpdateOrderVars = {
  status: OrderStatus
  order: OrderPUT
}

export function useUpdateOrder(
  onSuccess?: (order: Order) => void,
  onError?: (error: Error) => void,
) {
  const queryClient = useQueryClient()

  return useMutation<Order, Error, UpdateOrderVars>({
    mutationFn: ({ order, status }) => holdOrder(order, status),
    onSuccess: (response) => {
      console.log("Sent", response);
      queryClient.invalidateQueries({ queryKey: ['Orders'] });
      queryClient.invalidateQueries({ queryKey: ['Floors'] });
      queryClient.invalidateQueries({ queryKey: ['Tables'] });
      onSuccess?.(response)
    },
    onError: (error) => {
      console.log("Failed to update order:", error);
      onError?.(error)
    }
  });

};
