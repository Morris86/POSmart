import { useQuery } from '@tanstack/react-query'
import { getAllUsers } from '@/queries/Users'
import { DBUser } from '@/Interfaces/intefaces'


export function useAllUsers() {
  const { data, error, isLoading } = useQuery<DBUser[]>({
    queryKey: ["Users"],
    queryFn: () => getAllUsers(),
    staleTime: 0
  })
  return {
    Users: data ?? [],
    isLoading,
    error
  }
}
