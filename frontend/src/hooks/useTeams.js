import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as teamService from '../services/teamService';

/**
 * Query Keys
 */
export const teamKeys = {
  all: ['teams'],
  lists: () => [...teamKeys.all, 'list'],
  list: (filters) => [...teamKeys.lists(), filters],
  details: () => [...teamKeys.all, 'detail'],
  detail: (id) => [...teamKeys.details(), id],
  members: (id) => [...teamKeys.all, 'members', id],
  statistics: () => [...teamKeys.all, 'statistics'],
};

/**
 * Hook to fetch all teams
 */
export const useTeams = (params = {}) => {
  return useQuery({
    queryKey: teamKeys.list(params),
    queryFn: () => teamService.getAllTeams(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch single team by ID
 */
export const useTeam = (teamId) => {
  return useQuery({
    queryKey: teamKeys.detail(teamId),
    queryFn: () => teamService.getTeamById(teamId),
    enabled: !!teamId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch team members
 */
export const useTeamMembers = (teamId) => {
  return useQuery({
    queryKey: teamKeys.members(teamId),
    queryFn: () => teamService.getTeamMembers(teamId),
    enabled: !!teamId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch team statistics
 */
export const useTeamStatistics = () => {
  return useQuery({
    queryKey: teamKeys.statistics(),
    queryFn: () => teamService.getTeamStatistics(),
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to create a new team
 */
export const useCreateTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (teamData) => teamService.createTeam(teamData),
    onSuccess: () => {
      // Invalidate and refetch teams list
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
      queryClient.invalidateQueries({ queryKey: teamKeys.statistics() });
    },
  });
};

/**
 * Hook to update a team
 */
export const useUpdateTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, teamData }) => teamService.updateTeam(teamId, teamData),
    onSuccess: (data, variables) => {
      // Invalidate specific team detail and lists
      queryClient.invalidateQueries({ queryKey: teamKeys.detail(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
    },
  });
};

/**
 * Hook to delete a team
 */
export const useDeleteTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (teamId) => teamService.deleteTeam(teamId),
    onSuccess: () => {
      // Invalidate teams list
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
      queryClient.invalidateQueries({ queryKey: teamKeys.statistics() });
    },
  });
};

/**
 * Hook to add member(s) to team
 */
export const useAddTeamMembers = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, memberIds }) => teamService.addTeamMembers(teamId, memberIds),
    onSuccess: (data, variables) => {
      // Invalidate team members and team detail
      queryClient.invalidateQueries({ queryKey: teamKeys.members(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.detail(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
    },
  });
};

/**
 * Hook to remove member from team
 */
export const useRemoveTeamMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, memberId }) => teamService.removeTeamMember(teamId, memberId),
    onSuccess: (data, variables) => {
      // Invalidate team members and team detail
      queryClient.invalidateQueries({ queryKey: teamKeys.members(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.detail(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
    },
  });
};

/**
 * Hook to change team captain
 */
export const useChangeTeamCaptain = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, captainId }) => teamService.changeTeamCaptain(teamId, captainId),
    onSuccess: (data, variables) => {
      // Invalidate team detail and lists
      queryClient.invalidateQueries({ queryKey: teamKeys.detail(variables.teamId) });
      queryClient.invalidateQueries({ queryKey: teamKeys.lists() });
    },
  });
};
