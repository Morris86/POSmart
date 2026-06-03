import {Text, Image, ImageSourcePropType,StyleSheet} from 'react-native'
type props = {
  error: string,
  errorImage: ImageSourcePropType,
}

// Shows when a card is declined or any error happened
export default function PaymentError({error, errorImage}: props) {
  return (
    <>
      <Image
        source={errorImage}
        style={styles.image} />
      <Text style={styles.error}>{error}</Text>
    </>
  )
}

const styles = StyleSheet.create({
  error: {
    color: "red",
    fontWeight: "light",
    fontSize: 16
  },
  image: {
    width: 100,
    height: 150,
    resizeMode: 'contain', // or 'contain', 'stretch', 'repeat', 'center'
  },
  
})