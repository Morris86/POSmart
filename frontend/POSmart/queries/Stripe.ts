import { Order, receiptStuff, token } from "@/Interfaces/intefaces";
import api from "../api";
import { getResId, getToken, getUser, saveJWT } from "@/util/Users/userUtils";

const route = '/payment'

const restaurantId = async () => {
  const resId= await getResId()
  if (resId) {
    return resId
  } else {
    return '-1'
  }
}

export const fetchConnectionToken = async (): Promise<string> => {

  const response = await api.post<{ secret: string }>(route + '/connection_token', {}, {})

  if (!response) {
    throw Error('No data in response from ConnectionToken endpoint');
  }

  if (!response.secret) {
    throw Error('Missing `secret` in ConnectionToken JSON response');
  }
  return response.secret;
};

export const capturePaymentIntent = async (payment_intent_id: string): Promise<boolean> => {
  const parameters = {
    id: payment_intent_id,
  };

  const response = await api.post<{ status: string }>(route + '/capture_payment_intent', {}, parameters)

  if (response.status === "succeeded") {
    return true;
  } else {
    return false;
  }
}

export const fetchPaymentIntent = async (amount: number, tip: number): Promise<string> => {
  const parameters = {
    amount: Math.round(amount * 100),
    tip: Math.round(tip * 100)
  };

  const response = await api.post<{ client_secret: string }>(route + '/create_payment_intent', {}, parameters)

  if (!response?.client_secret) {
    throw Error('Missing `client_secret` in ConnectionToken JSON response');
  }
  return response.client_secret;
};

export const sendReceipt = async (receiptStuff: receiptStuff): Promise<{ receipt_url: string, receipt_pdf: string, message: string }> => {
  const parameters = {
    paymentIntentId: receiptStuff.paymentIntentId,
    order: receiptStuff.order,
    tax: receiptStuff.tax,
    tip: receiptStuff.tip,
    total: receiptStuff.total,
    email: receiptStuff.email
  }

  console.log(receiptStuff.tip)

  const response = await api.post<{ receipt_url: string, receipt_pdf: string, message: string }>(route + '/send_receipt', {}, parameters)

  if (!response) {
    throw Error('Server didnt send response or something happened')
  }

  return response
}

export const create_stripe_account = async (): Promise<{ token: token, onboarding_url: string }> => {
  const userObj: token = await getUser()
  const resp: any = await api.post(route + "/create_connect_account", { "restaurantId": await restaurantId() }, userObj)

  if (!resp) {
    throw new Error("No returned links or token")
  }

  console.log(resp)
  return resp
}

export const checkOnboarding = async () => {
  const resp: { valid: boolean, token: string } = await api.get(route + "/check_onboarding", { "restaurantId": await restaurantId() })
  if (resp.valid) {
    saveJWT(resp.token)
  }
  console.log(resp)
  return resp
}

export const create_refund = async (pId: string) => {
  const resp = await api.post(route + "/create_refund", {restaurantId: await restaurantId()}, {payment_intent_id: pId})
  if(!resp){
    throw new Error("No response from route")
  }
  return resp
}