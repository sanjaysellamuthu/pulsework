const express = require("express");
const {
  createTask,
  getTask,
  deleteTask,
  updateTaskStatus,
  getAllTaskStats,
  getRecentTasks,
  filterTasksByStatus,
  getTasksByPriority,
} = require("../controllers/taskController");
const { auth, authAdmin } = require("../middlewares/auth");
const router = express.Router();

router.post("/createTask", auth, authAdmin, createTask);
router.get("/getAllTasks", auth, getTask);
router.delete("/deleteTask", auth, authAdmin, deleteTask);
router.delete("/deleteTask/:id", auth, authAdmin, deleteTask);
router.patch("/updateStatus/:id", auth, updateTaskStatus);
router.patch("/updateStatus", auth, updateTaskStatus);
router.get("/getAllTaskStats", auth, getAllTaskStats);
router.get("/getRecentTasks", auth, getRecentTasks);
router.get("/status/:status", auth, filterTasksByStatus);
router.get("/tasksByPriority", auth, getTasksByPriority);
router.get("/priority/:priority", auth, getTasksByPriority);
module.exports = router;
