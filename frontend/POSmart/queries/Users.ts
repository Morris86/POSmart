import api from "@/api"
import {DBUser, signinUser, User, userObj, userPUT} from '../Interfaces/intefaces'
import { saveJWT, setResId } from "@/util/Users/userUtils"
import { useQuery } from "@tanstack/react-query"

const baseRoute = '/user'

const login = async (loginDetails: userObj) => {
  const resp: {user: User, token: string} = await api.post(baseRoute + '/login', {}, loginDetails)
  if(!resp){
    throw new Error('No response from login')
  }

  await saveJWT(resp.token)
  await setResId(resp.user.restaurantId.toString())

  console.log(resp.token)

  return resp
}

const signUp = async (signupDetails: signinUser) => {
  const resp: {user: User, token: string} = await api.post(baseRoute + '/register', {}, signupDetails)
  if(!resp){
    throw new Error('No response from register')
  }

  await saveJWT(resp.token)
  await setResId(resp.user.restaurantId.toString())

  return resp
}

const updateUser = async (userDetails: userPUT) => {
  const resp: any = await api.put(baseRoute, {}, userDetails)
  if(!resp){
    throw new Error('No response')
  }
  console.log(resp)
  return resp
}

const getAllUsers = async () => {
  const resp: DBUser[] = await api.get(baseRoute + '/all', {}, {})
  if(!resp){
    throw new Error('No response')
  }
  console.log(resp)
  return resp
}

export {login, signUp, updateUser, getAllUsers}
