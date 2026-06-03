import { View, Text, Pressable } from "react-native"

export function Info({ pageNum }: { pageNum: number }) {
  const pageRecord: Record<number, string> = {
    0: "POSmart integrates with Stripe Connect to securely process and manage your business's payments. " +
       "By setting up a Stripe Connect account, POSmart can route customer payments directly to your business. " +
       "Through your Stripe dashboard, you will have full visibility into your transaction history, the ability to issue refunds, " +
       "manage payouts to your bank account, view disputes, and monitor your account balance in real time.",

    1: "To get started, follow the link below to create your Stripe Connect account. " +
       "The setup process is guided and typically takes just a few minutes — you will need your business details and banking information on hand. " +
       "Once your Stripe Connect account is created and linked to POSmart, you will be able to create your owner account, " +
       "onboard and manage staff, and begin accepting payments from customers immediately.",
  }

  const content = pageRecord[pageNum]

  if (content === undefined) return null

  return (
    <View>
      <Text>{content}</Text>
      {pageNum === 1 && (
        <Pressable><Text>Test</Text></Pressable>
      )}
    </View>
  )
}