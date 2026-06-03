import { Role, token } from '@/Interfaces/intefaces';
import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store'

const decodeJWT = async () => {
  try {
    const token = await SecureStore.getItemAsync('token')
    const tokenVals = token?.split('.')[1]
    if (tokenVals) {
      return JSON.parse(atob(tokenVals))
    }
  } catch {
    // Keep auth guards safe when token payload is missing/corrupt.
  }
  return undefined
}

const saveJWT = async (token: string) => {
  await SecureStore.setItemAsync('token', token)
}

const getUser = async (): Promise<token> => {
  const token = await decodeJWT()
  return token
}

const getToken = async () => {
  const token = await SecureStore.getItemAsync('token')
  return token
}

const getRole = async () => {
  const tokenVals = await decodeJWT()
  return tokenVals.role
}


const logout = async () => {
  await SecureStore.deleteItemAsync('token')
  await SecureStore.deleteItemAsync('restaurantId')
}

const setResId = async (id: string) => {
  await SecureStore.setItemAsync('restaurantId', id)
}

const getResId = async () => {
  return await SecureStore.getItemAsync('restaurantId')
}

export {decodeJWT, saveJWT, getRole, logout, setResId, getResId, getUser, getToken}
