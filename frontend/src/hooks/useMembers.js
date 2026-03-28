/**
 * useMembers Hook
 * React Query hooks for member data management
 */
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import memberService from '../services/memberService';

/**
 * Hook to fetch all members with filters
 */
export const useMembers = (params = {}) => {
  return useQuery({
    queryKey: ['members', params],
    queryFn: () => memberService.getAllMembers(params),
    keepPreviousData: true, // Keep old data while fetching new page
  });
};

/**
 * Hook to fetch single member
 */
export const useMember = (id) => {
  return useQuery({
    queryKey: ['members', id],
    queryFn: () => memberService.getMemberById(id),
    enabled: !!id, // Only run if ID exists
  });
};

/**
 * Hook to create member
 */
export const useCreateMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberData) => memberService.createMember(memberData),
    onSuccess: () => {
      // Invalidate and refetch members list
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

/**
 * Hook to update member
 */
export const useUpdateMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, memberData }) => 
      memberService.updateMember(id, memberData),
    onSuccess: (data, variables) => {
      // Invalidate members list and specific member
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members', variables.id] });
    },
  });
};

/**
 * Hook to delete member
 */
export const useDeleteMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => memberService.deleteMember(id),
    onSuccess: () => {
      // Invalidate members list
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

/**
 * Hook to upload ID card
 */
export const useUploadIdCard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, file, idCardInfo, onProgress }) => 
      memberService.uploadIdCard(id, file, idCardInfo, onProgress),
    onSuccess: (data, variables) => {
      // Invalidate specific member to show new ID card
      queryClient.invalidateQueries({ queryKey: ['members', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
  });
};

/**
 * Hook to fetch member statistics
 */
export const useMemberStatistics = () => {
  return useQuery({
    queryKey: ['members', 'statistics'],
    queryFn: () => memberService.getMemberStatistics(),
  });
};

/**
 * Hook to fetch teams for a member
 */
export const useMemberTeams = (memberId) => {
  return useQuery({
    queryKey: ['members', Number(memberId), 'teams'],
    queryFn: () => memberService.getMemberTeams(memberId),
    enabled: !!memberId,
  });
};
