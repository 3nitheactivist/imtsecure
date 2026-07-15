const COOKIE_NAME = "imtsecure_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 8 * 60 * 60 * 1000, // 8 hours
};

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions);
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: cookieOptions.secure, sameSite: "lax" });
}

module.exports = { COOKIE_NAME, setAuthCookie, clearAuthCookie };
