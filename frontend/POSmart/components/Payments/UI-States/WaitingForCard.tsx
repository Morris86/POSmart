import { Image, Text, StyleSheet, View, Animated } from 'react-native'
import { useOrder } from '@/context/orderContext';
import { useEffect, useRef } from 'react';
import { usePayment } from '@/context/paymentContext';

export function WaitingForCard() {
  const { total } = useOrder()
  const { tipAmount } = usePayment()
  const pulseScale = useRef(new Animated.Value(0.8)).current;
  const pulseOpacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseScale, {
            toValue: 1.3,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 1200,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseScale, {
            toValue: 0.8,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.6,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    pulse.start();

    return () => pulse.stop();
  }, [pulseScale, pulseOpacity]);

  return (
    <View style={styles.container}>
      <View style={styles.imageWrapper}>
        <Animated.View
          style={[
            styles.pulseCircle,
            {
              transform: [{ scale: pulseScale }],
              opacity: pulseOpacity,
            },
          ]}
        />
        <Image
          source={require('../../../assets/images/tapPay.png')}
          style={styles.image}
        />
      </View>
      <Text style={styles.priceText}>${(total + tipAmount).toFixed(2)}</Text>
      <Text style={styles.instructionText}>Tap, Swipe, or Insert Card</Text>
      <View style={styles.divider} />
      <Text style={styles.helpText}>Please present payment method</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 24,
  },
  imageWrapper: {
    marginVertical: 16,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  pulseCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#0066FF',
  },
  image: {
    width: 120,
    height: 180,
    resizeMode: 'contain',
    zIndex: 1,
    marginLeft: 20,
  },
  priceText: {
    color: "#000",
    fontWeight: "700",
    fontSize: 48,
  },
  instructionText: {
    color: "#333",
    fontWeight: "600",
    fontSize: 18,
  },
  divider: {
    width: 60,
    height: 1,
    backgroundColor: "#E0E0E0",
  },
  helpText: {
    color: "#999",
    fontSize: 13,
    fontWeight: "400",
  },
});
