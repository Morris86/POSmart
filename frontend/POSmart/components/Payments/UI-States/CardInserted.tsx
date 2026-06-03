import { Text, StyleSheet, View } from 'react-native'

export function CardInserted() {
  return (
    <View style={styles.container}>
      <View style={styles.statusIndicator}>
        <View style={styles.pulse} />
      </View>
      <Text style={styles.title}>Card Detected</Text>
      <Text style={styles.subtitle}>Do not remove</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 16,
  },
  statusIndicator: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#E8F5E9",
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulse: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4CAF50",
  },
  title: {
    color: "#000",
    fontWeight: "700",
    fontSize: 24,
  },
  subtitle: {
    color: "#999",
    fontSize: 14,
    fontWeight: "400",
  },
});
