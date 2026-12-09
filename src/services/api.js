import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:20000/api/v1";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshPromise = null;

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pulseworks_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function clearStoredAuth() {
  localStorage.removeItem("pulseworks_token");
  localStorage.removeItem("pulseworks_user");
  window.dispatchEvent(new Event("pulseworks:session-expired"));
}

function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true })
      .then(({ data }) => {
        if (!data?.success || !data?.token) {
          clearStoredAuth();
          throw new Error(data?.message || "Session refresh failed");
        }
        localStorage.setItem("pulseworks_token", data.token);
        return data.token;
      })
      .catch((error) => {
        if ([401, 403].includes(error?.response?.status)) {
          clearStoredAuth();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isAuthEndpoint = /\/auth\/(login|logout|refresh)(?:\?|$)/.test(
      request?.url || "",
    );

    if (
      error.response?.status !== 401 ||
      !request ||
      request._retry ||
      isAuthEndpoint
    ) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      const token = await refreshAccessToken();
      request.headers = {
        ...request.headers,
        Authorization: `Bearer ${token}`,
      };
      return api(request);
    } catch {
      return Promise.reject(error);
    }
  },
);

export function getErrorMessage(error, fallback = "Something went wrong") {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

// Auth
export async function loginApi(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function logoutApi() {
  const { data } = await api.post("/auth/logout");
  return data;
}

export async function getMeApi() {
  const { data } = await api.get("/auth/me");
  return data;
}

// Tasks
export async function getTasksApi() {
  const { data } = await api.get("/task/getAllTasks");
  return data;
}

export async function getTasksByStatusApi(status) {
  const { data } = await api.get(`/task/status/${status}`);
  return data;
}

export async function getTasksByPriorityApi(priority) {
  const { data } = await api.get(`/task/priority/${priority}`);
  return data;
}

export async function getTaskStatsApi() {
  const { data } = await api.get("/task/getAllTaskStats");
  return data;
}

export async function getRecentTasksApi() {
  const { data } = await api.get("/task/getRecentTasks");
  return data;
}

export async function createTaskApi({ title, description, priority, assignedTo }) {
  const { data } = await api.post("/task/createTask", {
    taskName: title,
    taskDescription: description,
    priority,
    assignTo: assignedTo,
  });
  return data;
}

export async function updateTaskStatusApi(id, status) {
  const { data } = await api.patch(`/task/updateStatus/${id}`, { status });
  return data;
}

export async function deleteTaskApi(id) {
  const { data } = await api.delete(`/task/deleteTask/${id}`);
  return data;
}

// Users
export async function getUsersApi() {
  const { data } = await api.get("/user/getAllUsers");
  return data;
}

export async function createUserApi(payload) {
  const { data } = await api.post("/user/createUser", payload);
  return data;
}

export async function blockUserApi(userId, blocked) {
  const { data } = await api.post("/user/blockUser", { userId, blocked });
  return data;
}

export async function deleteUserApi(id) {
  const { data } = await api.delete(`/user/deleteUser/${id}`);
  return data;
}

export async function updateProfileApi(payload) {
  const { data } = await api.put("/user/profile", payload);
  return data;
}

export default api;
