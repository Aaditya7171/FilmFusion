

const isProduction = process.env.NODE_ENV === 'production';
const sameSiteSetting = isProduction ? 'none' : 'lax';

const COOKIE_OPTIONS = {

  auth: {
    httpOnly: true,
    secure: isProduction,
    sameSite: sameSiteSetting,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  },

  theme: {
    httpOnly: false,
    secure: isProduction,
    sameSite: sameSiteSetting,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  },

  session: {
    httpOnly: true,
    secure: isProduction,
    sameSite: sameSiteSetting,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/'
  }
};

const setAuthCookie = (res, token) => {
  res.cookie('filmfusion-auth-token', token, COOKIE_OPTIONS.auth);
};

const setThemeCookie = (res, theme) => {
  res.cookie('filmfusion-theme', theme, COOKIE_OPTIONS.theme);
};

const setSessionCookie = (res, sessionId) => {
  res.cookie('filmfusion-session', sessionId, COOKIE_OPTIONS.session);
};

const clearAuthCookie = (res) => {
  res.clearCookie('filmfusion-auth-token', {
    path: '/',
    httpOnly: true,
    secure: isProduction,
    sameSite: sameSiteSetting
  });
};

const clearThemeCookie = (res) => {
  res.clearCookie('filmfusion-theme', {
    path: '/',
    secure: isProduction,
    sameSite: sameSiteSetting
  });
};

const clearSessionCookie = (res) => {
  res.clearCookie('filmfusion-session', {
    path: '/',
    httpOnly: true,
    secure: isProduction,
    sameSite: sameSiteSetting
  });
};

const clearAllCookies = (res) => {
  clearAuthCookie(res);
  clearThemeCookie(res);
  clearSessionCookie(res);
};

const getTokenFromRequest = (req) => {

  if (req.cookies && req.cookies['filmfusion-auth-token']) {
    return req.cookies['filmfusion-auth-token'];
  }

  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  return null;
};

const getThemeFromRequest = (req) => {
  if (req.cookies && req.cookies['filmfusion-theme']) {
    return req.cookies['filmfusion-theme'];
  }
  return 'dark';
};

const validateCookieSettings = () => {
  if (process.env.NODE_ENV === 'production') {

    return COOKIE_OPTIONS.auth.secure && COOKIE_OPTIONS.theme.secure;
  }
  return true;
};

module.exports = {
  COOKIE_OPTIONS,
  setAuthCookie,
  setThemeCookie,
  setSessionCookie,
  clearAuthCookie,
  clearThemeCookie,
  clearSessionCookie,
  clearAllCookies,
  getTokenFromRequest,
  getThemeFromRequest,
  validateCookieSettings
};
