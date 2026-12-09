import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HeaderRow,
  Title,
  Muted,
  Button,
  TaskGrid,
  Card,
  Badge,
  Row,
  Select,
  SecondaryButton,
  DangerButton,
  Empty,
  ErrorText,
} from "../styles";
import {
  getTasksApi,
  getTasksByStatusApi,
  getTasksByPriorityApi,
  updateTaskStatusApi,
  deleteTaskApi,
  getErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [error, setError] = useState("");
  const nav = useNavigate();
  const { user } = useAuth();
  const role = user?.role || "user";

  async function load(nextStatus = statusFilter, nextPriority = priorityFilter) {
    setError("");
    try {
      let res;
      if (nextStatus !== "all") {
        res = await getTasksByStatusApi(nextStatus);
      } else if (nextPriority !== "all") {
        res = await getTasksByPriorityApi(nextPriority);
      } else {
        res = await getTasksApi();
      }
      let list = res?.data || [];
      if (nextStatus !== "all" && nextPriority !== "all") {
        list = list.filter((t) => t.priority === nextPriority);
      }
      setTasks(list);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load tasks"));
    }
  }

  async function status(id, nextStatus) {
    setError("");
    try {
      await updateTaskStatusApi(id, nextStatus);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update task status"));
    }
  }

  async function remove(id) {
    setError("");
    try {
      await deleteTaskApi(id);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete task"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleStatusFilterChange(event) {
    const val = event.target.value;
    setStatusFilter(val);
    load(val, priorityFilter);
  }

  function handlePriorityFilterChange(event) {
    const val = event.target.value;
    setPriorityFilter(val);
    load(statusFilter, val);
  }

  return (
    <>
      <HeaderRow>
        <div>
          <Title>{role === "admin" ? "All Tasks" : "My Tasks"}</Title>
          <Muted>View and manage task progress.</Muted>
        </div>
        <Row>
          <Select
            value={statusFilter}
            onChange={handleStatusFilterChange}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
          <Select
            value={priorityFilter}
            onChange={handlePriorityFilterChange}
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </Select>
          {role === "admin" && (
            <Button onClick={() => nav("/tasks/create")}>+ Create Task</Button>
          )}
        </Row>
      </HeaderRow>
      {error && <ErrorText style={{ marginBottom: 14 }}>{error}</ErrorText>}
      {tasks.length === 0 ? (
        <Empty>No tasks found.</Empty>
      ) : (
        <TaskGrid>
          {tasks.map((task) => (
            <Card key={task._id}>
              <Row>
                <Badge $type={task.priority}>
                  {task.priority?.toUpperCase()}
                </Badge>
                <Badge>
                  {task.status?.replace(/[_-]/g, " ").toUpperCase()}
                </Badge>
              </Row>
              <h3>{task.title}</h3>
              <p>{task.description}</p>
              <Muted>Assigned to: {task.assignedTo?.name || "—"}</Muted>
              {role === "admin" ? (
                <Row style={{ marginTop: 14 }}>
                  <Select
                    value={task.status}
                    onChange={(event) => status(task._id, event.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </Select>
                  <DangerButton onClick={() => remove(task._id)}>
                    Delete
                  </DangerButton>
                </Row>
              ) : (
                <Row style={{ marginTop: 14 }}>
                  <Select
                    value={task.status}
                    onChange={(event) => status(task._id, event.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </Select>
                </Row>
              )}
            </Card>
          ))}
        </TaskGrid>
      )}
    </>
  );
}
