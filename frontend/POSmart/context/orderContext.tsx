import React, { createContext, useContext, ReactNode } from "react";
import useOrderFlow from "@/hooks/Ordering/orderFlow";

// Create a type based on what the hook returns
export type PaymentContextType = ReturnType<typeof useOrderFlow>;

// Create context with the correct type (nullable at first)
const OrderContext = createContext<PaymentContextType | null>(null);

type OrderProviderProps = {
  children: ReactNode;
};

// lets me provide context from useOrderFlow to entire app
export function OrderProvider({ children }: OrderProviderProps) {
  const paymentState = useOrderFlow();

  return (
    <OrderContext.Provider value={paymentState}>
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error("usePayment must be used inside a <OrderProvider>");
  }
  return context;
}
