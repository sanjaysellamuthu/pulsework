import React, { useEffect, useState } from "react";
import { Title, Muted, Grid, Card, StatNumber, ErrorText } from "../styles";
import { getTaskStatsApi, getErrorMessage } from "../services/api";

export default function Analytics() {
  const [data, setData] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });
  const [error, setError] = useState("");

  async function loadAnalytics() {
    setError("");
    try {
      const res = await getTaskStatsApi();
      const stats = res?.data || {};
      setData({
        total: stats.totalTasks ?? 0,
        pending: stats.totalPendingTasks ?? 0,
        inProgress: stats.totalInProgressTasks ?? 0,
        completed: stats.totalCompletedTasks ?? 0,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load analytics"));
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  return (
    <>
      <Title>Analytics</Title>
      <Muted>Simple overview of task progress.</Muted>
      {error && <ErrorText style={{ marginTop: 12 }}>{error}</ErrorText>}
      <Grid style={{ marginTop: 20 }}>
        <Card>
          <Muted>Total</Muted>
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
    </>
  );
}
