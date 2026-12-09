const express = require("express");
const {
  loginFunction,
  logoutFunction,
  getMe,
  refreshSession,
} = require("../controllers/authController");
const { auth } = require("../middlewares/auth");

const router = express.Router();
router.post("/login", loginFunction);
router.post("/logout", logoutFunction);
router.post("/refresh", refreshSession);
router.get("/me", auth, getMe);
module.exports = router;
