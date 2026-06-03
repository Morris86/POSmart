import * as SecureStore from 'expo-secure-store'
import { ApiErrorResponse, HeadersMap } from "./Interfaces/intefaces";

class ApiError extends Error {
  status: number
  code?: string
  constructor(status: number, { error, message }: ApiErrorResponse) {
    super(message);
    this.status = status;
    this.code = error;
  }
}

const baseUrl = "http://localhost:3000";

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (response.ok) {
    return response.status === 204 ? ({} as T) : await response.json();
  } else {
    const error = await response.json();
    console.error(`API Error ${response.status}:`, error?.message ?? "Something went wrong");
    return {} as T;
  }
};


const get = async <T>(url: string, headers: HeadersMap = {}, data: any = {}): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token')
  let token = authToken ? authToken : ''
  headers = { ...headers, "authorization": token }
  const response = await fetch(
    baseUrl + url, {
    headers: { ...headers },
    method: "GET",
    credentials: "include"
  }
  );
  return await handleResponse<T>(response);
};

const post = async <T>(url: string, headers: HeadersMap = {}, data: any = {}): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token')
  let token = authToken ? authToken : ''
  headers = { ...headers, "authorization": token }
  const response = await fetch(baseUrl + url, {
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    method: "POST",
    body: JSON.stringify(data),
    credentials: "include",
  });
  return await handleResponse<T>(response);
};
const postForm = async <T>(url: string, headers: HeadersMap = {}, data: any): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token')
  let token = authToken ? authToken : ''
  headers = { ...headers, "authorization": token }
  const response = await fetch(baseUrl + url, {
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    method: "POST",
    body: new URLSearchParams(data),
    credentials: "include",
  });
  return await handleResponse<T>(response);
};

const putForm = async <T>(url: string, headers: HeadersMap = {}, data: any): Promise<T> => {
  const response = await fetch(baseUrl + url, {
    headers: {
      ...headers,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    method: "PUT",
    body: new URLSearchParams(data),
    credentials: "include",
  });
  return await handleResponse<T>(response);
};

const postMultipart = async <T>(
  url: string,
  headers: HeadersMap = {},
  formData: FormData
): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token');
  const token = authToken ?? '';
  const { 'Content-Type': _, ...safeHeaders } = { ...headers, authorization: token } as Record<string, string>;

  const response = await fetch(baseUrl + url, {
    method: "POST",
    headers: safeHeaders,
    body: formData,
    credentials: "include",
  });

  return await handleResponse<T>(response);
};

const putMultipart = async <T>(
  url: string,
  headers: HeadersMap = {},
  formData: FormData
): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token');
  const token = authToken ?? '';
  const { 'Content-Type': _, ...safeHeaders } = { ...headers, authorization: token } as Record<string, string>;


  const response = await fetch(baseUrl + url, {
    method: "PUT",
    headers: safeHeaders,
    body: formData,
    credentials: "include",
  });

  return await handleResponse<T>(response);
};

const put = async <T>(url: string, headers: HeadersMap = {}, data: any): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token')
  let token = authToken ? authToken : ''
  headers = { ...headers, "authorization": token }
  const response = await fetch(baseUrl + url, {
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    method: "PUT",
    body: JSON.stringify(data),
    credentials: "include",
  });
  return await handleResponse<T>(response);
};


const deleter = async <T>(url: string, headers: HeadersMap = {}, data?: any): Promise<T> => {
  const authToken = await SecureStore.getItemAsync('token')
  let token = authToken ? authToken : ''
  headers = { ...headers, "authorization": token }
  const response = await fetch(baseUrl + url, {
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    method: "DELETE",
    body: JSON.stringify(data),
    credentials: "include",
  })
  return await handleResponse<T>(response)
}

export default { get, post, put, postForm, putForm, deleter, postMultipart, putMultipart };
