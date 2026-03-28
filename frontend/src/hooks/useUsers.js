/**
 * React Query hooks for User data
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import userService from '../services/userService';

/**
 * Hook to fetch all users
 */
export const useUsers = (params = {}) => {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => userService.getAllUsers(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch single user
 */
export const useUser = (id) => {
  return useQuery({
    queryKey: ['users', Number(id)],
    queryFn: () => userService.getUserById(id),
    enabled: !!id,
  });
};

/**
 * Hook to fetch users by role
 */
export const useUsersByRole = (role) => {
  return useQuery({
    queryKey: ['users', 'role', role],
    queryFn: () => userService.getUsersByRole(role),
    enabled: !!role,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to create user
 */
export const useCreateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userData) => userService.createUser(userData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

/**
 * Hook to update user
 */
export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, userData }) => userService.updateUser(id, userData),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['users', Number(variables.id)] });
    },
  });
};

/**
 * Hook to delete user
 */
export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => userService.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};
