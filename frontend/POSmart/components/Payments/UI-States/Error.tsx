import { Text, Image, ImageSourcePropType, StyleSheet, View } from 'react-native'

interface ErrorProps {
  message: string;
  errorImage?: ImageSourcePropType;
}

export function Error({ message, errorImage }: ErrorProps) {
  return (
    <View style={styles.container}>
      <View style={styles.errorIconWrapper}>
        {errorImage ? (
          <Image
            source={errorImage}
            style={styles.image}
          />
        ) : (
          <View style={styles.defaultIcon}>
            <Text style={styles.iconText}>⚠</Text>
          </View>
        )}
      </View>
      <Text style={styles.title}>Payment Error</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.divider} />
      <Text style={styles.helpText}>Please try again or contact support</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 16,
  },
  errorIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#FFEBEE",
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: 80,
    height: 80,
    resizeMode: 'contain',
  },
  defaultIcon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 48,
  },
  title: {
    color: "#D32F2F",
    fontWeight: "700",
    fontSize: 24,
  },
  message: {
    color: "#333",
    fontSize: 16,
    fontWeight: "500",
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  divider: {
    width: 60,
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 8,
  },
  helpText: {
    color: "#999",
    fontSize: 13,
    fontWeight: "400",
  },
});
