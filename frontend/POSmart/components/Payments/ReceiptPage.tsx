import { useState } from 'react'
import { Text, TextInput, Pressable, StyleSheet, TouchableOpacity } from 'react-native'
import { usePayment } from '../../context/paymentContext'
import { PaymentStates } from '../../util/Payments/paymentStates'
import { useNavigationPath } from '@/lib/navigationContext'
import { router } from 'expo-router'
import { useOrder } from '@/context/orderContext'
import { openWebsite } from '@/util/Payments/openSite'

type Props = {
  setButtonDisabled: React.Dispatch<React.SetStateAction<boolean>>;
};


export function ReceiptPage({ setButtonDisabled }: Props) {
  const { setUIState, recentlyPaid} = usePayment()
  const [email, setEmail] = useState('')
  const [receiptResponse, setResponse] = useState('')
  const [receiptPdf, setReceiptPdf] = useState('') // <-- new
  const [Error, setError] = useState('')
  const [shouldConinue, setShouldContinue] = useState(false)
  const { setSelectedPath } = useNavigationPath()
  const { switchOrder } = useOrder()

  const handleSubmit = () => {
    setReceiptPdf(recentlyPaid?.receipt_pdf || '')
    setShouldContinue(true)
  }

  const handleContinue = () => {
    setButtonDisabled(false)
    switchOrder(0)
    setSelectedPath('/(tabs)/menu')
    router.push('/(tabs)/menu')
    setUIState(PaymentStates.Initial)
  }

  return (
    <>
      {receiptResponse && (
        <>
          <TouchableOpacity onPress={() => {
            openWebsite(receiptResponse)
            switchOrder(0)
          }}>
            <Text style={styles.linkText}>View Receipt</Text>
          </TouchableOpacity>
        </>
      )}
      {receiptPdf && ( // <-- new
        <>
          <TouchableOpacity onPress={() => {
            openWebsite(receiptPdf)
            switchOrder(0)
          }
          }>
            <Text style={styles.linkText}>View PDF Receipt</Text>
          </TouchableOpacity>
        </>
      )
      }
      <Text style={styles.header}>Would you like your receipt?</Text>
      <TextInput
        onChangeText={setEmail}
        value={email}
        placeholder='Enter your email'
      />
      {
        !shouldConinue ? (
          <>
            <Pressable style={styles.button} onPress={handleSubmit}>
              <Text style={styles.buttonText}>View receipt</Text>
            </Pressable>
            <Pressable style={styles.button} onPress={handleContinue}>
              <Text style={styles.buttonText}>No thank you</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable style={styles.button} onPress={handleContinue}>
              <Text style={styles.buttonText}>Continue</Text>
            </Pressable>
          </>
        )
      }
      {
        Error && (
          <Text style={styles.errorText}>{Error}</Text>
        )
      }
    </>
  )
}

const styles = StyleSheet.create({
  header: {
    color: "black",
    fontWeight: "bold",
    fontSize: 32
  },
  errorText: {
    color: "red",
    fontWeight: "bold",
    fontSize: 16
  },
  linkText: {
    color: "blue",
    fontWeight: "bold",
    fontSize: 16
  },
  button: {
    backgroundColor: "#0066FF",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: 240,
    alignItems: "center",
  },
  buttonPress: {
    backgroundColor: "#25487dff"
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
  },
})