import { Text, StyleSheet, View } from 'react-native'
import { useOrder } from '@/context/orderContext';
import { usePayment } from '@/context/paymentContext';

export function Initial() {
  const { total } = useOrder()
  
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Order Total</Text>
      <Text style={styles.priceText}>${(total).toFixed(2)}</Text>
      <Text style={styles.subtitle}>Ready to accept payment</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 8,
  },
  label: {
    color: "#666",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  priceText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 48,
  },
  subtitle: {
    color: "#999",
    fontSize: 13,
    fontWeight: "400",
  },
});
