import api from "@/api"
import { Floor, FloorPOST, FloorPUT, Table, TablePOST, TablePUT } from "@/Interfaces/intefaces"
import { getResId } from "@/util/Users/userUtils"

const baseRoute = '/layout'

const restaurantId = async () => {
  const resId = await getResId()
  if (resId) {
    return resId
  } else {
    return '-1'
  }
}

export const addTable = async (table: TablePOST) => {
  const resp: Table = await api.post(baseRoute + '/change', { "restaurantId": await restaurantId() }, table)
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}

export const updateTable = async (table: TablePUT) => {
  const resp: Table = await api.put(baseRoute + '/change', { "restaurantId": await restaurantId() }, table)
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}

export const deleteTable = async (id: number) => {
  const resp: Table = await api.deleter(baseRoute + `/change/${id}`, { restaurantId: await restaurantId() })
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}

export const getAllTables = async () => {
  const resp: Table[] = await api.get(baseRoute + `/all_tables`, { restaurantId: await restaurantId() })
  if (!resp) {
    throw new Error('No response from login')
  }

  console.log('tables:')
  resp.forEach(t => console.log(t))
  return resp
}

export const getAllFloors = async () => {
  const resp: Floor[] = await api.get(baseRoute + `/all`, { restaurantId: await restaurantId() })
  if (!resp) {
    throw new Error('No response from login')
  }


  console.log('floors:' + resp)


  return resp
}


export const addFloor = async (floor: FloorPOST) => {
  const resp: Floor = await api.post(baseRoute + '/change_floor', { "restaurantId": await restaurantId() }, floor)
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}

export const updateFloor = async (floor: FloorPUT) => {
  const resp: Floor = await api.put(baseRoute + '/change_floor', { "restaurantId": await restaurantId() }, floor)
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}

export const deleteFloor = async (id: number) => {
  const resp: Floor = await api.deleter(baseRoute + `/change_floor/${id}`, { restaurantId: await restaurantId() })
  if (!resp) {
    throw new Error('No response from login')
  }

  return resp
}


