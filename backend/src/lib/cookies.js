const COOKIE_NAME = "imtsecure_token";

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  // Frontend (Vercel) and backend (Render) live on different domains in
  // production, so the cookie is cross-site from the browser's perspective —
  // SameSite=Lax is not sent on cross-site XHR/fetch, only Lax's own
  // top-level-navigation case. "None" (which requires Secure) is required for
  // the cookie to come back on API calls once the two are on separate domains.
  sameSite: isProduction ? "none" : "lax",
  maxAge: 8 * 60 * 60 * 1000, // 8 hours
};

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions);
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite,
  });
}

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };
