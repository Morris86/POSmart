import { Linking } from "react-native";

export const openWebsite = async (url: string) => {
  const supported = await Linking.canOpenURL(url);
  if (supported) {
    await Linking.openURL(url);
  } else {
    console.error("Don't know how to open this URL:", url);
  }
};