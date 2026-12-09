const { supabase } = require("../db/db");
const { serializeUser } = require("../utils/serialize");

const ACCESS_COOKIE = "pulseworks_token";
const REFRESH_COOKIE = "pulseworks_refresh_token";
const REFRESH_COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

function cookieOptions(maxAge) {
  const secure =
    process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure,
    sameSite:
      process.env.COOKIE_SAME_SITE || (secure ? "none" : "lax"),
    path: "/",
    maxAge,
  };
}

function setSessionCookies(res, session) {
  res.cookie(
    ACCESS_COOKIE,
    session.access_token,
    cookieOptions((session.expires_in || 3600) * 1000),
  );
  res.cookie(
    REFRESH_COOKIE,
    session.refresh_token,
    cookieOptions(REFRESH_COOKIE_MAX_AGE),
  );
}

function clearSessionCookies(res) {
  const options = cookieOptions(undefined);
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}

async function getProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,name,role,status")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data;
}

exports.loginFunction = async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!email.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: "Please provide email and password",
    });
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      if (error.status === 400 || error.status === 401) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password",
        });
      }
      if (error.status === 429) {
        return res.status(429).json({
          success: false,
          message: "Too many login attempts. Please try again later.",
        });
      }
      throw error;
    }

    const profile = await getProfile(data.user.id);
    if (!profile) {
      return res.status(403).json({
        success: false,
        message: "User profile is not configured",
      });
    }
    if (!profile.status) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked. Contact admin.",
      });
    }

    setSessionCookies(res, data.session);
    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      user: serializeUser(profile),
      token: data.session.access_token,
    });
  } catch (error) {
    console.error("Supabase login failed", error);
    return res.status(500).json({
      success: false,
      message: "Unable to log in right now",
    });
  }
};

exports.logoutFunction = async (req, res) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : null;
  const accessToken = bearerToken || req.cookies?.[ACCESS_COOKIE];

  try {
    if (accessToken) {
      const { error } = await supabase.auth.admin.signOut(accessToken, "global");
      if (error && ![401, 403].includes(error.status)) {
        throw error;
      }
    }
    clearSessionCookies(res);
    return res.status(200).json({
      success: true,
      message: "User logged out successfully",
    });
  } catch (error) {
    console.error("Supabase logout failed", error);
    clearSessionCookies(res);
    return res.status(500).json({
      success: false,
      message: "Unable to revoke the session",
    });
  }
};

exports.refreshSession = async (req, res) => {
  const refreshToken =
    req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  if (!refreshToken) {
    clearSessionCookies(res);
    return res.status(401).json({
      success: false,
      message: "Refresh session is missing",
    });
  }

  try {
    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error) {
      if (error.status && error.status < 500) {
        clearSessionCookies(res);
        return res.status(401).json({
          success: false,
          message: "Session has expired. Please sign in again.",
        });
      }
      throw error;
    }

    if (!data.session || !data.user) {
      clearSessionCookies(res);
      return res.status(401).json({
        success: false,
        message: "Session has expired. Please sign in again.",
      });
    }

    const profile = await getProfile(data.user.id);
    if (!profile) {
      clearSessionCookies(res);
      return res.status(401).json({
        success: false,
        message: "User profile is not configured",
      });
    }
    if (!profile.status) {
      clearSessionCookies(res);
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked",
      });
    }

    setSessionCookies(res, data.session);
    return res.status(200).json({
      success: true,
      user: serializeUser(profile),
      token: data.session.access_token,
    });
  } catch (error) {
    console.error("Supabase session refresh failed", error);
    return res.status(503).json({
      success: false,
      message: "Unable to refresh the session right now",
    });
  }
};

exports.getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    user: serializeUser(req.user),
  });
};
