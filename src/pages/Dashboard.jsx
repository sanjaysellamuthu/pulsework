import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  HeaderRow,
  Title,
  Muted,
  Grid,
  Card,
  StatNumber,
  Button,
  Badge,
  Row,
  ErrorText,
} from "../styles";
import {
  getTaskStatsApi,
  getRecentTasksApi,
  getErrorMessage,
} from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const [data, setData] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const { user } = useAuth();

  async function loadDashboard() {
    setError("");
    try {
      const [statsRes, recentRes] = await Promise.all([
        getTaskStatsApi(),
        getRecentTasksApi(),
      ]);
      const stats = statsRes?.data || {};
      setData({
        total: stats.totalTasks ?? 0,
        pending: stats.totalPendingTasks ?? 0,
        inProgress: stats.totalInProgressTasks ?? 0,
        completed: stats.totalCompletedTasks ?? 0,
      });
      setRecentTasks(recentRes?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load dashboard"));
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <>
      <HeaderRow>
        <div>
          <Title>Dashboard</Title>
          <Muted>Simple task management for your workspace.</Muted>
        </div>
        {user?.role === "admin" && (
          <Button onClick={() => nav("/tasks/create")}>+ Create Task</Button>
        )}
      </HeaderRow>
      {error && <ErrorText style={{ marginBottom: 16 }}>{error}</ErrorText>}
      <Grid>
        <Card>
          <Muted>Total Tasks</Muted>
          <StatNumber>{data.total}</StatNumber>
        </Card>
        <Card>
          <Muted>Pending</Muted>
          <StatNumber>{data.pending}</StatNumber>
        </Card>
        <Card>
          <Muted>In Progress</Muted>
          <StatNumber>{data.inProgress}</StatNumber>
        </Card>
        <Card>
          <Muted>Completed</Muted>
          <StatNumber>{data.completed}</StatNumber>
        </Card>
      </Grid>
      <Card>
        <h3>Recent Tasks</h3>
        {recentTasks.length === 0 ? (
          <p>Use Tasks to manage work in your workspace.</p>
        ) : (
          <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
            {recentTasks.map((task) => (
              <div
                key={task._id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 12px",
                  border: "1px solid #eee",
                  borderRadius: 10,
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>{task.title}</strong>
                  <Muted style={{ marginTop: 2 }}>
                    {task.assignedTo?.name
                      ? `Assigned to ${task.assignedTo.name}`
                      : task.description}
                  </Muted>
                </div>
                <Row>
                  <Badge $type={task.priority}>
                    {task.priority?.toUpperCase()}
                  </Badge>
                  <Badge>
                    {task.status?.replace(/[_-]/g, " ").toUpperCase()}
                  </Badge>
                </Row>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
