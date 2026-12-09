const { supabase } = require("../db/db");
const { isUuid } = require("../utils/ids");
const { serializeUser } = require("../utils/serialize");

function respondWithError(res, error, context) {
  console.error(context, error);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

exports.createUser = async (req, res) => {
  const { email, name, password } = req.body;
  const role = req.body.role || "user";
  const status = req.body.status === undefined ? true : req.body.status;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide email, name, and password",
    });
  }
  if (!["admin", "user"].includes(role) || typeof status !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Invalid role or status",
    });
  }

  try {
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: email.trim().toLowerCase(),
        password,
        email_confirm: true,
        user_metadata: { name: name.trim() },
      });

    if (authError) {
      if (authError.status === 422 || authError.code === "email_exists") {
        return res.status(409).json({
          success: false,
          message: "User with this email already exists",
        });
      }
      if (authError.status && authError.status < 500) {
        return res.status(400).json({
          success: false,
          message: authError.message,
        });
      }
      throw authError;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .update({
        email: authData.user.email,
        name: name.trim(),
        role,
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", authData.user.id)
      .select("id,email,name,role,status")
      .single();

    if (profileError) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(
        authData.user.id,
      );
      if (deleteError) {
        console.error("Could not roll back Supabase Auth user", deleteError);
      }
      throw profileError;
    }

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: serializeUser(profile),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to create user");
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id,email,name,role,status")
      .eq("role", "user")
      .order("name", { ascending: true });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeUser),
      message: "Users fetched successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to fetch users");
  }
};

exports.blockUsers = async (req, res) => {
  const userId = req.params.id || req.body?.userId || req.body?.id;
  if (!userId) {
    return res.status(400).json({
      success: false,
      message: "Please provide userId",
    });
  }
  if (!isUuid(userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid user id",
    });
  }

  try {
    const { data: user, error: findError } = await supabase
      .from("profiles")
      .select("id,email,name,role,status")
      .eq("id", userId)
      .maybeSingle();

    if (findError) {
      throw findError;
    }
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (user.role === "admin") {
      return res.status(400).json({
        success: false,
        message: "Admin users cannot be blocked",
      });
    }

    const nextStatus =
      typeof req.body?.blocked === "boolean"
        ? !req.body.blocked
        : !user.status;
    const { data: updatedUser, error: updateError } = await supabase
      .from("profiles")
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", userId)
      .select("id,email,name,role,status")
      .single();

    if (updateError) {
      throw updateError;
    }

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: serializeUser(updatedUser),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to update user");
  }
};

exports.deleteUsers = async (req, res) => {
  const id = req.params.id || req.body?.id || req.body?.userId || req.query?.id;
  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Please provide user id",
    });
  }
  if (!isUuid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid user id",
    });
  }

  try {
    const { data: user, error: findError } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      throw findError;
    }
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) {
      if (error.status === 404) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "User is deleted",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to delete user");
  }
};

exports.updateProfile = async (req, res) => {
  const name = req.body?.name;
  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please provide a valid name",
    });
  }

  try {
    const { data, error } = await supabase
      .from("profiles")
      .update({ name: name.trim(), updated_at: new Date().toISOString() })
      .eq("id", req.user.id)
      .select("id,email,name,role,status")
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: serializeUser(data),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to update profile");
  }
};
