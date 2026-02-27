import {
  useQuery,
  useMutation,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function useApiQuery<T>(
  key: string[],
  url: string,
  options?: Omit<UseQueryOptions<T>, 'queryKey' | 'queryFn'>,
) {
  return useQuery<T>({
    queryKey: key,
    queryFn: () => api.get<T>(url),
    ...options,
  });
}

export function useApiMutation<TData = unknown, TVariables = unknown>(
  url: string,
  method: 'post' | 'patch' | 'delete' = 'post',
  options?: Omit<UseMutationOptions<TData, unknown, TVariables>, 'mutationFn'>,
) {
  return useMutation<TData, unknown, TVariables>({
    mutationFn: (variables) => {
      if (method === 'delete') {
        return api.delete<TData>(url);
      }
      return api[method]<TData>(url, variables);
    },
    ...options,
  });
}
