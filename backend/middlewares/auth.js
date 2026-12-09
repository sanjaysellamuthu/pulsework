const { supabase } = require("../db/db");
const { serializeUser } = require("../utils/serialize");

exports.auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length)
      : null;
  const token = bearerToken || req.cookies?.pulseworks_token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized access",
    });
  }

  try {
    const { data: authData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !authData.user) {
      const status =
        authError?.status && authError.status >= 500 ? 503 : 401;
      return res.status(status).json({
        success: false,
        message:
          status === 401
            ? "Invalid or expired token"
            : "Authentication service is unavailable",
      });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,email,name,role,status")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Unable to load authenticated profile", profileError);
      return res.status(503).json({
        success: false,
        message: "Unable to verify the user profile",
      });
    }
    if (!profile) {
      return res.status(401).json({
        success: false,
        message: "No user profile found",
      });
    }
    if (!profile.status) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked",
      });
    }

    req.user = serializeUser(profile);
    return next();
  } catch (error) {
    console.error("Authentication check failed", error);
    return res.status(503).json({
      success: false,
      message: "Authentication service is unavailable",
    });
  }
};

exports.authAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "This route is only for admin users",
    });
  }
  return next();
};

exports.authUsers = (req, res, next) => {
  if (req.user.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "This route is only for users",
    });
  }
  return next();
};
