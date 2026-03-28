/**
 * Auth Store using Zustand
 * Manages authentication state with persistence to localStorage
 */
import { create } from 'zustand';

const useAuthStore = create((set) => ({
  // State
  user: JSON.parse(localStorage.getItem('user')) || null,
  token: localStorage.getItem('token') || null,
  isAuthenticated: !!localStorage.getItem('token'),

  // Actions
  login: (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    set({
      user: userData,
      token: token,
      isAuthenticated: true,
    });
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  updateUser: (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    set({ user: userData });
  },

  // Check if user has specific role
  hasRole: (roles) => {
    const state = useAuthStore.getState();
    if (!state.user) return false;
    return Array.isArray(roles) 
      ? roles.includes(state.user.role) 
      : state.user.role === roles;
  },

  // Check if user is Admin
  isAdmin: () => {
    const state = useAuthStore.getState();
    return state.user?.role === 'Admin';
  },

  // Check if user is Admin or OrgLead
  isAdminOrOrgLead: () => {
    const state = useAuthStore.getState();
    return ['Admin', 'OrgLead'].includes(state.user?.role);
  },

  // Check if user is Team Captain
  isTeamCaptain: () => {
    const state = useAuthStore.getState();
    return state.user?.role === 'TeamCaptain';
  },
}));

export default useAuthStore;
