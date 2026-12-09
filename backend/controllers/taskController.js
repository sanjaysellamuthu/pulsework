const User = require("../models/user");
const Task = require("../models/tasks");

exports.createTask = async (req, res) => {
  try {
    const checkUserDetails = req.user;
    const taskName = req.body.taskName || req.body.title;
    const taskDescription = req.body.taskDescription || req.body.description;
    const priority = req.body.priority || "low";
    const assignTo = req.body.assignTo || req.body.assignedTo;

    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }

    const checkUser = await User.findOne({ _id: assignTo });
    if (!checkUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (checkUser.status === false) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }

    const createdTask = await Task.create({
      title: taskName,
      description: taskDescription,
      priority,
      assignedTo: assignTo,
      assignedBy: checkUserDetails._id,
    });

    const populatedTask = await Task.findById(createdTask._id).populate(
      "assignedTo",
      "name email",
    );

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: populatedTask,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTask = async (req, res) => {
  try {
    const userRole = req.user.role;
    let getAllTasks;
    if (userRole === "admin") {
      getAllTasks = await Task.find({ assignedBy: req.user._id })
        .populate("assignedTo", "name email")
        .populate("assignedBy", "name email")
        .sort({ createdAt: -1 });
    } else {
      getAllTasks = await Task.find({ assignedTo: req.user._id })
        .populate("assignedTo", "name email")
        .populate("assignedBy", "name email")
        .sort({ createdAt: -1 });
    }
    return res.status(200).json({
      success: true,
      data: getAllTasks,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// Only the admin who created the task can delete it
exports.deleteTask = async (req, res) => {
  try {
    const id = req.params.id || req.body?.id || req.query?.id;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Please provide task id",
      });
    }

    const deletedTask = await Task.findOneAndDelete({
      _id: id,
      assignedBy: req.user._id,
    });
    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const id = req.params.id || req.body?.id;
    let { status } = req.body;

    if (!id || !status) {
      return res.status(400).json({
        success: false,
        message: "Please provide task id and status",
      });
    }

    if (status === "in_progress") {
      status = "in-progress";
    }

    if (!["pending", "in-progress", "completed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const filter =
      req.user.role === "admin"
        ? { _id: id, assignedBy: req.user._id }
        : { _id: id, assignedTo: req.user._id };

    const updatedTask = await Task.findOneAndUpdate(
      filter,
      { status },
      { new: true },
    ).populate("assignedTo", "name email");

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found or unauthorized",
      });
    }

    return res.status(200).json({
      success: true,
      data: updatedTask,
      message: "Task status updated successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllTaskStats = async (req, res) => {
  try {
    const queryFilter =
      req.user.role === "admin"
        ? { assignedBy: req.user._id }
        : { assignedTo: req.user._id };

    const [
      totalTasks,
      totalPendingTasks,
      totalInProgressTasks,
      totalCompletedTasks,
    ] = await Promise.all([
      Task.countDocuments(queryFilter),
      Task.countDocuments({ ...queryFilter, status: "pending" }),
      Task.countDocuments({ ...queryFilter, status: "in-progress" }),
      Task.countDocuments({ ...queryFilter, status: "completed" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalTasks,
        totalPendingTasks,
        totalInProgressTasks,
        totalCompletedTasks,
      },
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    const userDetails = req.user;
    const filter =
      userDetails.role === "admin"
        ? { assignedBy: userDetails._id }
        : { assignedTo: userDetails._id };

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      data: tasks,
      message: "Recent tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.filterTasksByStatus = async (req, res) => {
  try {
    let { status } = req.params;
    if (status === "in_progress") {
      status = "in-progress";
    }
    const user = req.user;
    const filter =
      user.role === "admin"
        ? { assignedBy: user._id, status }
        : { assignedTo: user._id, status };

    const tasks = await Task.find(filter).populate("assignedTo", "name email");
    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTasksByPriority = async (req, res) => {
  try {
    const priority = req.params.priority || req.query.priority;
    const user = req.user;
    const filter =
      user.role === "admin"
        ? { assignedBy: user._id }
        : { assignedTo: user._id };

    if (priority) {
      filter.priority = priority;
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
