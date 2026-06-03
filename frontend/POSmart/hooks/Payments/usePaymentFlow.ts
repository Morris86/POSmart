import {
  PaymentIntent,
  useStripeTerminal
} from '@stripe/stripe-terminal-react-native'
import {
  capturePaymentIntent,
  fetchPaymentIntent
} from '../../queries/Stripe'
import { useEffect, useState } from "react";
import { PaymentState, PaymentStates } from '../../util/Payments/paymentStates';
import { useOrder } from '@/context/orderContext';
import { useSendReceipt } from './useSendReceipt';
import { Order } from '@/Interfaces/intefaces';
import { useQueryClient } from '@tanstack/react-query';


export default function usePaymentLogic() {
  const [UIState, setUIState] = useState<PaymentState>(PaymentStates.PreMounting)
  const [paymentIntent, setPaymentIntent] = useState<PaymentIntent.Type | null>(null)
  const [simCard, setSimCard] = useState('4242424242424242')
  const [tipAmount, setTipAmount] = useState<number>(0)
  const { mutateAsync: sendReceipt, isPending } = useSendReceipt()
  const queryClient = useQueryClient()
  const [recentlyPaid, setRecentlyPaid] = useState<{ receipt_url: string, receipt_pdf: string, message: string }>()
  const [isProcessing, setIsProcessing] = useState(false)
  const { total, updateOrder, getCurrentOrder, subtotal, tax, switchOrder } = useOrder()

  const {
    initialize,
    discoverReaders,
    connectReader,
    disconnectReader,
    retrievePaymentIntent,
    collectPaymentMethod,
    confirmPaymentIntent,
    setSimulatedCard,
    getConnectedReader,
    loading
  } = useStripeTerminal({
    onUpdateDiscoveredReaders: async (readers) => {
      if (!readers || readers.length === 0) return;

      const m2Reader = readers.find((r) => r.deviceType === 'stripeM2');
      if (!m2Reader) return;

      // If discovery finds a reader that is already connected, just update the UI
      if (m2Reader.status === 'online') {
        setUIState(PaymentStates.Initial);
        return;
      }

      try {
        const { reader, error } = await connectReader(
          { reader: m2Reader, locationId: m2Reader.locationId },
          'bluetoothScan'
        );

        if (error) {
          // If the error is just that we're already connected, that's a success for us
          if ((error.code as string) === 'AlreadyConnectedToReader') {
            setUIState(PaymentStates.Initial);
          } else {
            setUIState(PaymentStates.ConnectReaderError);
          }
        } else {
          setUIState(PaymentStates.Initial);
        }
      } catch (err) {
        console.log('Error during reader connection:', err);
      }
    },
    onDidRequestReaderInput: () => setUIState(PaymentStates.WaitingForCard),
    onDidRequestReaderDisplayMessage: () => setUIState(PaymentStates.RemoveCard),
    onDidReportReaderEvent: async (event) => {
      if (event.toString() === "cardInserted") setUIState(PaymentStates.CardInserted);
      else if (event.toString() === "cardTapped") setUIState(PaymentStates.CardTapped);
      else if (event.toString() === "cardRemoved") setUIState(PaymentStates.Processing);
    },
  });

  // INITIALIZATION LOGIC
  useEffect(() => {
    const runInit = async () => {
      const { error } = await initialize();
      if (error) {
        setUIState(PaymentStates.GeneralError);
        return;
      }

      // Check if a reader is already connected from a previous session
      const connectedReader = await getConnectedReader();

      if (connectedReader && Object.keys(connectedReader).length > 0) {
        console.log("Reader already connected on reload:", connectedReader.serialNumber);
        setUIState(PaymentStates.Initial); // Set UI to ready immediately
      } else {
        await handleDiscoverReaders(); // Only discover if nothing is connected
      }
    }

    runInit();
  }, []);

  const handleDiscoverReaders = async () => {
    // Safety check: don't discover if we are already connected
    const connectedReader = await getConnectedReader();
    if (connectedReader && Object.keys(connectedReader).length > 0) {
      setUIState(PaymentStates.Initial);
      return;
    }

    const { error } = await discoverReaders({
      discoveryMethod: "bluetoothScan",
      simulated: true,
    });

    if (error) {
      if ((error.code as string) === "AlreadyConnectedToReader") {
        setUIState(PaymentStates.Initial);
      } else {
        setUIState(PaymentStates.DiscoverError);
      }
    }
  };

  // --- Payment Flow (Remains the same as your original) ---
  const sendRec = async (paymentIntent: string, email: string, order: Order, total: number, tip: number, tax: number) => {
    await sendReceipt({ paymentIntentId: paymentIntent, email, order, total, tip, tax },
      {
        onSuccess: (response) => {
          queryClient.invalidateQueries({ queryKey: ['Orders'] })
          setRecentlyPaid(response)
        }
      }
    )
  }

  const handleCardSelection = async (card: string) => setSimCard(card)

  const collectPayment = async () => {
    if (total === 0) {
      setUIState("PriceError")
      return
    }
    setUIState(PaymentStates.AddTip)
  };

  const proceedWithPayment = async (tip: number) => {
    setTipAmount(tip)
    const clientSecret = await fetchPaymentIntent(total, tip);
    await setSimulatedCard(simCard)
    if (!clientSecret) {
      setUIState(PaymentStates.GeneralError)
      console.log('createPaymentIntent failed');
      return;
    }
    const { paymentIntent, error } = await retrievePaymentIntent(clientSecret);
    if (error) {
      setUIState(PaymentStates.GeneralError)
      console.log(`Couldn't retrieve payment intent: ${error.message}`);
    } else if (paymentIntent) {
      console.log("========================== Collecting payment method ============================")
      const { paymentIntent: collectedPaymentIntent, error: collectError } =
        await collectPaymentMethod({ paymentIntent });

      if (collectError) {
        setUIState(PaymentStates.CollectIntentError)
        console.log(`collectPaymentMethod failed: ${collectError.message}`);
      } else if (collectedPaymentIntent) {
        console.log("======================== Succeeded Remove card maybe? ==============================")
        console.log('collectPaymentMethod succeeded');
        processPayment(collectedPaymentIntent, tip);
      }
    }
  };

  const processPayment = async (paymentIntent: PaymentIntent.Type, tip: number) => {
    if (isProcessing) return
    setIsProcessing(true)
    try {
      const { paymentIntent: processed, error } = await confirmPaymentIntent({ paymentIntent });

      if (error) {
        setUIState(PaymentStates.ConfirmPaymentError);
        return;
      }

      if (!processed) return;

      console.log("Status after confirm:", processed.status);

      if (processed.status === "requiresCapture") {
        await capturePaymentIntent(processed.id);
      }

      setPaymentIntent(processed);

      const intentId = processed.id;

      if (await updateOrder({ ...getCurrentOrder(), paymentIntentId: intentId }, "PAID")) {
        await sendRec(intentId, 'test', getCurrentOrder(), subtotal, tip, tax);
        setUIState(PaymentStates.Success)
      } else {
        setUIState(PaymentStates.GeneralError)
      }
    } finally {
      setIsProcessing(false)
    }
  }

  return { UIState, handleCardSelection, setUIState, collectPayment, proceedWithPayment, loading, paymentIntent, tipAmount, recentlyPaid }

}