import { useQuery } from '@tanstack/react-query'
import { getAllTables } from '@/queries/tables'
import { Table } from '@/Interfaces/intefaces'


export function useAllTables() {
  const { data, error, isLoading } = useQuery<Table[]>({
    queryKey: ["Tables"],
    queryFn: () => getAllTables(),
    staleTime: 0
  })
  return {
    Tables: data ?? [],
    isLoading,
    error
  }
}
