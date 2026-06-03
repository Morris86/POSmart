import { Image, Text, StyleSheet, View } from 'react-native'

export function RemoveCard() {
  return (
    <View style={styles.container}>
      <View style={styles.imageWrapper}>
        <Image
          source={require('../../../assets/images/removeCard.png')}
          style={styles.image}
        />
      </View>
      <Text style={styles.title}>Remove Card</Text>
      <Text style={styles.subtitle}>Please take your card</Text>
      <View style={styles.divider} />
      <Text style={styles.helpText}>Transaction processing</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 20,
  },
  imageWrapper: {
    marginVertical: 16,
  },
  image: {
    width: 120,
    height: 180,
    resizeMode: 'contain',
  },
  title: {
    color: "#000",
    fontWeight: "700",
    fontSize: 24,
  },
  subtitle: {
    color: "#333",
    fontWeight: "600",
    fontSize: 16,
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
