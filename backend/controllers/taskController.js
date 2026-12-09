const { supabase } = require("../db/db");
const { isUuid } = require("../utils/ids");
const { serializeTask, serializeUser } = require("../utils/serialize");

const TASK_SELECT = [
  "id",
  "title",
  "description",
  "priority",
  "status",
  "created_at",
  "updated_at",
  "assignedTo:profiles!tasks_assigned_to_fkey(id,email,name,role,status)",
  "assignedBy:profiles!tasks_assigned_by_fkey(id,email,name,role,status)",
].join(",");

const TASK_STATUSES = ["pending", "in-progress", "completed"];
const TASK_PRIORITIES = ["low", "medium", "high"];

function taskOwnerColumn(user) {
  return user.role === "admin" ? "assigned_by" : "assigned_to";
}

function normalizeStatus(status) {
  return status === "in_progress" ? "in-progress" : status;
}

function respondWithError(res, error, context) {
  console.error(context, error);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

exports.createTask = async (req, res) => {
  const taskName = req.body.taskName || req.body.title;
  const taskDescription = req.body.taskDescription || req.body.description;
  const priority = req.body.priority || "low";
  const assignTo = req.body.assignTo || req.body.assignedTo;

  if (!taskName || !taskDescription || !assignTo) {
    return res.status(400).json({
      success: false,
      message: "Please provide all the required fields",
    });
  }
  if (!TASK_PRIORITIES.includes(priority)) {
    return res.status(400).json({
      success: false,
      message: "Invalid priority value",
    });
  }
  if (!isUuid(assignTo)) {
    return res.status(400).json({
      success: false,
      message: "Invalid assigned user id",
    });
  }

  try {
    const { data: assignee, error: assigneeError } = await supabase
      .from("profiles")
      .select("id,status")
      .eq("id", assignTo)
      .maybeSingle();

    if (assigneeError) {
      throw assigneeError;
    }
    if (!assignee) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (!assignee.status) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }

    const { data: createdTask, error } = await supabase
      .from("tasks")
      .insert({
        title: taskName,
        description: taskDescription,
        priority,
        assigned_to: assignTo,
        assigned_by: req.user.id,
      })
      .select(TASK_SELECT)
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: serializeTask(createdTask),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to create task");
  }
};

exports.getTask = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq(taskOwnerColumn(req.user), req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
      message: "Tasks fetched successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to fetch tasks");
  }
};

exports.deleteTask = async (req, res) => {
  const id = req.params.id || req.body?.id || req.query?.id;
  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Please provide task id",
    });
  }
  if (!isUuid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task id",
    });
  }

  try {
    const { data, error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("assigned_by", req.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to delete task");
  }
};

exports.updateTaskStatus = async (req, res) => {
  const id = req.params.id || req.body?.id;
  const status = normalizeStatus(req.body?.status);

  if (!id || !status) {
    return res.status(400).json({
      success: false,
      message: "Please provide task id and status",
    });
  }
  if (!isUuid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid task id",
    });
  }
  if (!TASK_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status value",
    });
  }

  try {
    const { data, error } = await supabase
      .from("tasks")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq(taskOwnerColumn(req.user), req.user.id)
      .select(TASK_SELECT)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Task not found or unauthorized",
      });
    }

    return res.status(200).json({
      success: true,
      data: serializeTask(data),
      message: "Task status updated successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to update task status");
  }
};

async function countTasks(column, userId, status) {
  let query = supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq(column, userId);

  if (status) {
    query = query.eq("status", status);
  }

  const { count, error } = await query;
  if (error) {
    throw error;
  }
  return count ?? 0;
}

exports.getAllTaskStats = async (req, res) => {
  try {
    const ownerColumn = taskOwnerColumn(req.user);
    const counts = await Promise.all([
      countTasks(ownerColumn, req.user.id),
      countTasks(ownerColumn, req.user.id, "pending"),
      countTasks(ownerColumn, req.user.id, "in-progress"),
      countTasks(ownerColumn, req.user.id, "completed"),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalTasks: counts[0],
        totalPendingTasks: counts[1],
        totalInProgressTasks: counts[2],
        totalCompletedTasks: counts[3],
      },
      message: "Task stats fetched successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to fetch task stats");
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq(taskOwnerColumn(req.user), req.user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
      message: "Recent tasks fetched successfully",
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to fetch recent tasks");
  }
};

exports.filterTasksByStatus = async (req, res) => {
  const status = normalizeStatus(req.params.status);
  if (!TASK_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Invalid status value",
    });
  }

  try {
    const { data, error } = await supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq(taskOwnerColumn(req.user), req.user.id)
      .eq("status", status)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to filter tasks");
  }
};

exports.getTasksByPriority = async (req, res) => {
  const priority = req.params.priority || req.query.priority;
  if (priority && !TASK_PRIORITIES.includes(priority)) {
    return res.status(400).json({
      success: false,
      message: "Invalid priority value",
    });
  }

  try {
    let query = supabase
      .from("tasks")
      .select(TASK_SELECT)
      .eq(taskOwnerColumn(req.user), req.user.id)
      .order("created_at", { ascending: false });

    if (priority) {
      query = query.eq("priority", priority);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(serializeTask),
    });
  } catch (error) {
    return respondWithError(res, error, "Unable to filter tasks by priority");
  }
};
