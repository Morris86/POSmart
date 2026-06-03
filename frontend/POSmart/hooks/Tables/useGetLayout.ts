import { useQuery } from '@tanstack/react-query'
import { getAllFloors } from '@/queries/tables'
import { Floor } from '@/Interfaces/intefaces'

export function useGetLayout() {
  const { data, error, isLoading, refetch } = useQuery<Floor[], Error>({
    queryKey: ['Floors'],
    queryFn: () => getAllFloors(),
    staleTime: 0,
  })

  return {
    Floors: data ?? [],
    error,
    isLoading,
    refetch,
  }
}
