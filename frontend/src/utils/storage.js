import { AUTH_TOKEN_KEY } from '../constants/app';

export const tokenStorage = {
  get() {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } catch {
      // Ignore storage write failure
    }
  },
  clear() {
    try {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // Ignore storage clear failure
    }
  }
};
