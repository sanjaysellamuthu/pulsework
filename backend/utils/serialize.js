function serializeUser(user) {
  if (!user) {
    return null;
  }

  const id = user.id || user._id;
  return {
    ...user,
    id,
    _id: id,
    blocked: user.status === false,
  };
}

function serializeTask(task) {
  if (!task) {
    return null;
  }

  return {
    ...task,
    id: task.id,
    _id: task.id,
    createdAt: task.created_at,
    updatedAt: task.updated_at,
    assignedTo: serializeUser(task.assignedTo),
    assignedBy: serializeUser(task.assignedBy),
  };
}

module.exports = { serializeTask, serializeUser };
