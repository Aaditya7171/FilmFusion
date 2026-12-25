import Cookies from 'js-cookie';

const COOKIE_NAMES = {
  AUTH_TOKEN: 'filmfusion-auth-token',
  THEME: 'filmfusion-theme',
  SESSION: 'filmfusion-session'
};

const COOKIE_OPTIONS = {

  default: {
    expires: 7,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
  },

  theme: {
    expires: 365,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax'
  }
};

export const getAuthToken = () => {
  return Cookies.get(COOKIE_NAMES.AUTH_TOKEN) || null;
};

export const setAuthToken = (token) => {
  Cookies.set(COOKIE_NAMES.AUTH_TOKEN, token, COOKIE_OPTIONS.default);
};

export const removeAuthToken = () => {
  Cookies.remove(COOKIE_NAMES.AUTH_TOKEN);
};

export const getThemePreference = () => {
  return Cookies.get(COOKIE_NAMES.THEME) || 'dark';
};

export const setThemePreference = (theme) => {
  if (!['dark', 'light', 'purple'].includes(theme)) {
    console.warn('Invalid theme preference:', theme);
    return;
  }
  Cookies.set(COOKIE_NAMES.THEME, theme, COOKIE_OPTIONS.theme);
};

export const removeThemePreference = () => {
  Cookies.remove(COOKIE_NAMES.THEME);
};

export const getSessionId = () => {
  return Cookies.get(COOKIE_NAMES.SESSION) || null;
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};

export const clearAllCookies = () => {
  removeAuthToken();
  removeThemePreference();
  Cookies.remove(COOKIE_NAMES.SESSION);
};

export const getAllCookies = () => {
  return {
    authToken: getAuthToken(),
    theme: getThemePreference(),
    sessionId: getSessionId()
  };
};

export const areCookiesEnabled = () => {
  try {

    const testKey = 'filmfusion-test';
    Cookies.set(testKey, 'test', { expires: 1 });
    const testValue = Cookies.get(testKey);
    Cookies.remove(testKey);
    return testValue === 'test';
  } catch (error) {
    return false;
  }
};

export const migrateFromLocalStorage = () => {
  try {

    const localToken = localStorage.getItem('filmfusion-token');
    if (localToken && !getAuthToken()) {
      setAuthToken(localToken);
    }

    const localTheme = localStorage.getItem('filmfusion-theme');
    if (localTheme && !Cookies.get(COOKIE_NAMES.THEME)) {
      setThemePreference(localTheme);
    }

    console.log('Migration from localStorage to cookies completed');
  } catch (error) {
    console.warn('Failed to migrate from localStorage to cookies:', error);
  }
};

export const syncWithLocalStorage = () => {
  try {

    const cookieToken = getAuthToken();
    const localToken = localStorage.getItem('filmfusion-token');

    if (cookieToken && cookieToken !== localToken) {
      localStorage.setItem('filmfusion-token', cookieToken);
    } else if (!cookieToken && localToken) {
      localStorage.removeItem('filmfusion-token');
    }

    const cookieTheme = getThemePreference();
    const localTheme = localStorage.getItem('filmfusion-theme');

    if (cookieTheme && cookieTheme !== localTheme) {
      localStorage.setItem('filmfusion-theme', cookieTheme);
    }
  } catch (error) {
    console.warn('Failed to sync cookies with localStorage:', error);
  }
};

const cookieUtils = {
  getAuthToken,
  setAuthToken,
  removeAuthToken,
  getThemePreference,
  setThemePreference,
  removeThemePreference,
  getSessionId,
  isAuthenticated,
  clearAllCookies,
  getAllCookies,
  areCookiesEnabled,
  migrateFromLocalStorage,
  syncWithLocalStorage,
  COOKIE_NAMES
};

export default cookieUtils;
