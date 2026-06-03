import { Text } from "react-native";
import { isSupported } from "@/app/_layout";

export default function PaymentPage() {
  if (!isSupported) {
    return (<Text>Stripe Terminal is not available in Expo Go</Text>)
  } 

  const PaymentScreen = require("../../../components/Payments/Payment").default;
  const PaymentProvider = require('../../../context/paymentContext').PaymentProvider
  return (
    <PaymentProvider>
      <PaymentScreen />
    </PaymentProvider>
  );
}
