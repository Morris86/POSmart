import * as SecureStore from 'expo-secure-store'

export const getOnboardURL = async () => {
  const url = await SecureStore.getItemAsync('onboarding_url')
  if(url)
    return url
  return undefined
}

export const saveOnboardURL = async (url: string) => {
  await SecureStore.setItemAsync('onboarding_url', url)
}