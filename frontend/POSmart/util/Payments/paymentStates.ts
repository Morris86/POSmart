export const PaymentStates = {
  Initial: "Initial",
  AddTip: "AddTip",
  WaitingForCard: "WaitingForCard",
  CardInserted: "CardInserted",
  CardTapped: "CardTapped",
  RemoveCard: "RemoveCard",
  Processing: "Processing",
  Success: "Success",
  GeneralError: "GeneralError",
  ConnectReaderError: "ConnectReaderError",
  DiscoverError: "DiscoverError",
  CollectIntentError: "CollectIntentError",
  ConfirmPaymentError: "ConfirmPaymentError",
  CapturePaymentError: "CapturePaymentError",
  PriceError: "PriceError",
  PreMounting: "PreMounting"
} as const;

export type PaymentState = keyof typeof PaymentStates;
