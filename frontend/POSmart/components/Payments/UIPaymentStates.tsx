import { usePayment } from '../../context/paymentContext';
import { Initial } from './UI-States/Initial';
import { AddTip } from './UI-States/AddTip';
import { WaitingForCard } from './UI-States/WaitingForCard';
import { CardInserted } from './UI-States/CardInserted';
import { RemoveCard } from './UI-States/RemoveCard';
import { Processing } from './UI-States/Processing';
import { Error } from './UI-States/Error';
import { Text } from 'react-native'

const errorMessages: { [key: string]: string } = {
  DiscoverError: "Couldn't find a reader. Make sure one is powered on nearby.",
  ConnectReaderError: "Connection failed. Try again or restart reader.",
  CollectIntentError: "Card read failure - retry.",
  ConfirmPaymentError: "Payment could not be authorized.",
  CapturePaymentError: "Payment authorized but not completed.",
  GeneralError: "Internal error - try again.",
  PriceError: "Cannot pay for a $0 order"
};

const errorImage = require('../../assets/images/errorIcon.png');

export function RenderContent() {
  const { UIState } = usePayment()

  switch (UIState) {
    case "Initial":
      return <Initial />;
    case "AddTip":
      return <AddTip />;
    case "WaitingForCard":
      return <WaitingForCard />;
    case "CardInserted":
      return <CardInserted />;
    case "RemoveCard":
      return <RemoveCard />;
    case "Processing":
      return <Processing />;
    case "ConnectReaderError":
      return <Text>Loading...</Text>
    case "DiscoverError":
    case "CollectIntentError":
    case "ConfirmPaymentError":
    case "CapturePaymentError":
    case "GeneralError":
    case "PriceError":
      return <Error message={errorMessages[UIState]} errorImage={errorImage} />;
    default:
      if (UIState.startsWith("Message:"))
        return <Error message={UIState.replace("Message:", "")} />;
      return <Error message={UIState} />;
  }
}
