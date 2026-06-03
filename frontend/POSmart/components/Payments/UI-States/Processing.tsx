import { View, ActivityIndicator, Text, StyleSheet } from 'react-native'

export function Processing() {
  return (
    <View style={styles.container}>
      <View style={styles.spinnerWrapper}>
        <ActivityIndicator size="large" color="#0066FF" />
      </View>
      <Text style={styles.title}>Processing Payment</Text>
      <Text style={styles.subtitle}>Please wait...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 24,
  },
  spinnerWrapper: {
    marginVertical: 16,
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
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
});
