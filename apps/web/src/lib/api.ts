import { getToken } from "./session";
import type { Activity, Task, User, WorkspaceMember, WorkspaceSummary } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? API_URL.replace(/\/api$/, "");

type RequestOptions = RequestInit & {
  auth?: boolean;
};

async function request<T>(path: string, options: RequestOptions = {}) {
  const headers = new Headers(options.headers ?? {});

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (options.auth !== false) {
    const token = getToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: "no-store"
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(payload?.message ?? "Request failed.");
  }

  return (await response.json()) as T;
}

export const api = {
  register(input: { name: string; email: string; password: string }) {
    return request<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      auth: false,
      body: JSON.stringify(input)
    });
  },

  login(input: { email: string; password: string }) {
    return request<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      auth: false,
      body: JSON.stringify(input)
    });
  },

  me() {
    return request<{ user: User }>("/auth/me");
  },

  listWorkspaces() {
    return request<{ workspaces: WorkspaceSummary[] }>("/workspaces");
  },

  createWorkspace(input: { name: string; description: string }) {
    return request<{ workspace: WorkspaceSummary }>("/workspaces", {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  listMembers(workspaceId: string) {
    return request<{ members: WorkspaceMember[] }>(`/workspaces/${workspaceId}/members`);
  },

  addMember(workspaceId: string, input: { email: string }) {
    return request<{ member: WorkspaceMember }>(`/workspaces/${workspaceId}/members`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  listTasks(workspaceId: string) {
    return request<{ tasks: Task[] }>(`/workspaces/${workspaceId}/tasks`);
  },

  createTask(
    workspaceId: string,
    input: {
      title: string;
      description: string;
      assigneeId?: string | null;
      dueDate?: string | null;
      priority: "low" | "medium" | "high";
    }
  ) {
    return request<{ task: Task }>(`/workspaces/${workspaceId}/tasks`, {
      method: "POST",
      body: JSON.stringify(input)
    });
  },

  updateTask(
    taskId: string,
    input: Partial<{
      title: string;
      description: string;
      status: "todo" | "in_progress" | "done";
      assigneeId: string | null;
      dueDate: string | null;
      priority: "low" | "medium" | "high";
    }>
  ) {
    return request<{ task: Task }>(`/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(input)
    });
  },

  listActivity(workspaceId: string) {
    return request<{ activities: Activity[] }>(`/workspaces/${workspaceId}/activity`);
  }
};