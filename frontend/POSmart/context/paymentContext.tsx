import React, { createContext, useContext, ReactNode } from "react";
import usePaymentLogic from "../hooks/Payments/usePaymentFlow"; // Your original hook

// Create a type based on what the hook returns
export type PaymentContextType = ReturnType<typeof usePaymentLogic>;

// Create context with the correct type (nullable at first)
const PaymentContext = createContext<PaymentContextType | null>(null);

type PaymentProviderProps = {
  children: ReactNode;
};

// lets me provide context from usePaymentFlow to entire payment page
export function PaymentProvider({ children }: PaymentProviderProps) {
  const paymentState = usePaymentLogic();

  return (
    <PaymentContext.Provider value={paymentState}>
      {children}
    </PaymentContext.Provider>
  );
}

export function usePayment() {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error("usePayment must be used inside a <PaymentProvider>");
  }
  return context;
}
