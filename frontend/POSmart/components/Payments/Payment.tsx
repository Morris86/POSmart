import { StyleSheet, View, Pressable, Text } from 'react-native'
import { usePayment } from '../../context/paymentContext';
import { ReceiptPage } from './ReceiptPage';
import CardSelector from './CardSelector';
import { useState } from 'react';
import { StateWrapper } from './StateWrapper';
import { useOrder } from '@/context/orderContext';

export default function Payment() {
  const { setUIState, UIState, handleCardSelection, collectPayment } = usePayment()
  const { activeOrder, total } = useOrder()
  const [disabled, setDisabled] = useState<boolean>(false)

  // Error states that show reset button
  const errorStates = [
    "DiscoverError",
    "ConnectReaderError",
    "CollectIntentError",
    "ConfirmPaymentError",
    "CapturePaymentError",
    "GeneralError",
    "PriceError"
  ];

  // Processing states where UI should be locked
  const processingStates = [
    "WaitingForCard",
    "CardInserted",
    "Processing",
    "RemoveCard",
    "AddTip"
  ];


  const isErrorState = errorStates.includes(UIState);
  const isProcessingState = processingStates.includes(UIState);

  const handleResetState = () => {
    setUIState("Initial")
    setDisabled(false)
  }

  const handleCollectPayment = () => {
    setDisabled(true)
    collectPayment()
  }

  return (
    <View style={styles.container}>
      {/* Success state: show receipt page */}
      {UIState === "Success" ? (
        <ReceiptPage setButtonDisabled={setDisabled} />
      ) : UIState === 'PreMounting' ? (
        <Text>Loading...</Text>
      ) : isErrorState ? (
        /* Error state: show error UI with reset button */
        <StateWrapper
          button={{
            label: "Reset State",
            onPress: handleResetState,
            disabled: false,
          }}
        />
      ) : isProcessingState ? (
        <StateWrapper />
      ) : (
        /* Initial/Action states: show normal flow with active buttons */
        <StateWrapper
          button={{
            label: "Collect Payment",
            onPress: handleCollectPayment,
            disabled: disabled,
            additionalDisabled: activeOrder === null || activeOrder === 0 || total === 0,
          }}
        >
          <CardSelector onSelect={handleCardSelection} />
        </StateWrapper>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 20,
  },
});

const tipStyles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 16,
  },
  label: {
    color: '#000',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
});
