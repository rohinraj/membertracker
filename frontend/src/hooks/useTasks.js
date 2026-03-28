import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as taskService from '../services/taskService';

/**
 * Query Keys
 */
export const taskKeys = {
  all: ['tasks'],
  lists: () => [...taskKeys.all, 'list'],
  list: (filters) => [...taskKeys.lists(), filters],
  details: () => [...taskKeys.all, 'detail'],
  detail: (id) => [...taskKeys.details(), id],
  progress: (id, filters) => [...taskKeys.all, 'progress', id, filters],
  memberTasks: (memberId, filters) => [...taskKeys.all, 'member', memberId, filters],
  statistics: () => [...taskKeys.all, 'statistics'],
};

/**
 * Hook to fetch all tasks
 */
export const useTasks = (params = {}) => {
  return useQuery({
    queryKey: taskKeys.list(params),
    queryFn: () => taskService.getAllTasks(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to fetch single task by ID
 */
export const useTask = (taskId) => {
  return useQuery({
    queryKey: taskKeys.detail(taskId),
    queryFn: () => taskService.getTaskById(taskId),
    enabled: !!taskId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch task progress
 */
export const useTaskProgress = (taskId, params = {}) => {
  return useQuery({
    queryKey: taskKeys.progress(taskId, params),
    queryFn: () => taskService.getTaskProgress(taskId, params),
    enabled: !!taskId,
    staleTime: 1000 * 60 * 2, // 2 minutes (shorter for progress tracking)
  });
};

/**
 * Hook to fetch member tasks
 */
export const useMemberTasks = (memberId, params = {}) => {
  return useQuery({
    queryKey: taskKeys.memberTasks(memberId, params),
    queryFn: () => taskService.getMemberTasks(memberId, params),
    enabled: !!memberId,
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to fetch task statistics
 */
export const useTaskStatistics = () => {
  return useQuery({
    queryKey: taskKeys.statistics(),
    queryFn: () => taskService.getTaskStatistics(),
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to create a new task
 */
export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskData) => taskService.createTask(taskData),
    onSuccess: () => {
      // Invalidate and refetch tasks list
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.statistics() });
    },
  });
};

/**
 * Hook to update a task
 */
export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, taskData }) => taskService.updateTask(taskId, taskData),
    onSuccess: (data, variables) => {
      // Invalidate specific task detail and lists
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.statistics() });
    },
  });
};

/**
 * Hook to delete a task
 */
export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (taskId) => taskService.deleteTask(taskId),
    onSuccess: () => {
      // Invalidate tasks list
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.statistics() });
    },
  });
};

/**
 * Hook to update member progress
 */
export const useUpdateMemberProgress = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, memberId, progressData }) =>
      taskService.updateMemberProgress(taskId, memberId, progressData),
    onSuccess: (data, variables) => {
      // Invalidate task progress and task detail
      queryClient.invalidateQueries({ queryKey: taskKeys.progress(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.memberTasks(variables.memberId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.statistics() });
    },
  });
};

/**
 * Hook to assign team to task
 */
export const useAssignTeamToTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, teamId }) => taskService.assignTeamToTask(taskId, teamId),
    onSuccess: (data, variables) => {
      // Invalidate task detail and lists
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.progress(variables.taskId) });
    },
  });
};

/**
 * Hook to unassign team from task
 */
export const useUnassignTeamFromTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ taskId, teamId }) => taskService.unassignTeamFromTask(taskId, teamId),
    onSuccess: (data, variables) => {
      // Invalidate task detail and lists
      queryClient.invalidateQueries({ queryKey: taskKeys.detail(variables.taskId) });
      queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
      queryClient.invalidateQueries({ queryKey: taskKeys.progress(variables.taskId) });
    },
  });
};
