"use client";

import clsx from "clsx";
import { useEffect, useMemo, useState } from "react";
import { io, Socket } from "socket.io-client";

import { api, SOCKET_URL } from "@/lib/api";
import { clearToken, hasToken } from "@/lib/session";
import type { Activity, Task, User, WorkspaceMember, WorkspaceSummary } from "@/lib/types";

const statusLabels: Record<Task["status"], string> = {
  todo: "Todo",
  in_progress: "In Progress",
  done: "Done"
};

const priorityTone: Record<Task["priority"], string> = {
  low: "bg-pine/10 text-pine",
  medium: "bg-gold/20 text-ink",
  high: "bg-accent/15 text-accentDark"
};

function formatTimestamp(value: string | null) {
  if (!value) {
    return "No due date";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(value));
}

export function DashboardClient() {
  const [user, setUser] = useState<User | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspaceForm, setWorkspaceForm] = useState({ name: "", description: "" });
  const [inviteEmail, setInviteEmail] = useState("");
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "medium" as Task["priority"],
    assigneeId: "",
    dueDate: ""
  });

  const selectedWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.id === selectedWorkspaceId) ?? null,
    [selectedWorkspaceId, workspaces]
  );

  async function loadWorkspaceData(workspaceId: string) {
    const [memberResponse, taskResponse, activityResponse] = await Promise.all([
      api.listMembers(workspaceId),
      api.listTasks(workspaceId),
      api.listActivity(workspaceId)
    ]);

    setMembers(memberResponse.members);
    setTasks(taskResponse.tasks);
    setActivities(activityResponse.activities);
  }

  async function bootstrap() {
    if (!hasToken()) {
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const [userResponse, workspaceResponse] = await Promise.all([api.me(), api.listWorkspaces()]);
      setUser(userResponse.user);
      setWorkspaces(workspaceResponse.workspaces);

      const nextWorkspaceId = selectedWorkspaceId || workspaceResponse.workspaces[0]?.id || "";
      setSelectedWorkspaceId(nextWorkspaceId);

      if (nextWorkspaceId) {
        await loadWorkspaceData(nextWorkspaceId);
      } else {
        setMembers([]);
        setTasks([]);
        setActivities([]);
      }
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load dashboard.";
      setError(message);
      if (message.toLowerCase().includes("authentication")) {
        clearToken();
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!selectedWorkspaceId || !hasToken()) {
      return;
    }

    let socket: Socket | null = io(SOCKET_URL, {
      transports: ["websocket"]
    });

    socket.emit("workspace:join", selectedWorkspaceId);
    socket.on("workspace:refresh", (payload: { workspaceId: string }) => {
      if (payload.workspaceId === selectedWorkspaceId) {
        void bootstrap();
      }
    });

    return () => {
      socket?.emit("workspace:leave", selectedWorkspaceId);
      socket?.disconnect();
      socket = null;
    };
  }, [selectedWorkspaceId]);

  async function handleCreateWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceForm.name.trim()) {
      return;
    }

    try {
      await api.createWorkspace(workspaceForm);
      setWorkspaceForm({ name: "", description: "" });
      await bootstrap();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to create workspace.");
    }
  }

  async function handleInviteMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWorkspaceId || !inviteEmail.trim()) {
      return;
    }

    try {
      await api.addMember(selectedWorkspaceId, { email: inviteEmail });
      setInviteEmail("");
      await bootstrap();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to add team member.");
    }
  }

  async function handleCreateTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedWorkspaceId || !taskForm.title.trim()) {
      return;
    }

    try {
      await api.createTask(selectedWorkspaceId, {
        title: taskForm.title,
        description: taskForm.description,
        assigneeId: taskForm.assigneeId || null,
        dueDate: taskForm.dueDate ? new Date(taskForm.dueDate).toISOString() : null,
        priority: taskForm.priority
      });

      setTaskForm({ title: "", description: "", priority: "medium", assigneeId: "", dueDate: "" });
      await bootstrap();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to create task.");
    }
  }

  async function updateTaskStatus(taskId: string, status: Task["status"]) {
    try {
      await api.updateTask(taskId, { status });
      await bootstrap();
    } catch (submissionError) {
      setError(submissionError instanceof Error ? submissionError.message : "Unable to update task.");
    }
  }

  function handleLogout() {
    clearToken();
    window.location.href = "/login";
  }

  if (loading) {
    return <div className="rounded-xl2 border border-ink/10 bg-white/70 p-8 text-ink/70">Loading workspace...</div>;
  }

  if (!hasToken()) {
    return (
      <div className="rounded-xl2 border border-ink/10 bg-white/70 p-8 text-ink/70">
        You are not signed in. Use the login or register page to enter the workspace.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-xl2 border border-ink/10 bg-white/80 p-6 shadow-panel backdrop-blur">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Command center</p>
              <h1 className="mt-2 text-4xl font-semibold text-ink">Ship work without losing the thread.</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/70">
                Create shared workspaces, assign owners, and broadcast live updates as tasks move from backlog to done.
              </p>
            </div>
            <div className="rounded-3xl bg-fog px-5 py-4 text-sm text-ink/70">
              <p className="font-medium text-ink">{user?.name}</p>
              <p>{user?.email}</p>
              <button className="mt-3 text-accentDark underline-offset-4 hover:underline" onClick={handleLogout} type="button">
                Log out
              </button>
            </div>
          </div>
        </div>

        <form className="rounded-xl2 border border-ink/10 bg-ink p-6 text-canvas shadow-panel" onSubmit={handleCreateWorkspace}>
          <p className="text-sm uppercase tracking-[0.25em] text-gold">New workspace</p>
          <div className="mt-4 space-y-3">
            <input
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-gold"
              onChange={(event) => setWorkspaceForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Launch team operations"
              value={workspaceForm.name}
            />
            <textarea
              className="min-h-24 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 outline-none transition focus:border-gold"
              onChange={(event) => setWorkspaceForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="A short description for this workspace"
              value={workspaceForm.description}
            />
            <button className="rounded-2xl bg-gold px-4 py-3 text-sm font-medium text-ink" type="submit">
              Create workspace
            </button>
          </div>
        </form>
      </section>

      {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

      <section className="grid gap-6 xl:grid-cols-[280px_1fr_340px]">
        <aside className="space-y-4 rounded-xl2 border border-ink/10 bg-white/80 p-5 shadow-panel backdrop-blur">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Workspaces</p>
            <h2 className="mt-2 text-xl font-semibold text-ink">Your teams</h2>
          </div>

          <div className="space-y-3">
            {workspaces.length ? (
              workspaces.map((workspace) => (
                <button
                  className={clsx(
                    "w-full rounded-3xl border px-4 py-4 text-left transition",
                    workspace.id === selectedWorkspaceId
                      ? "border-accent bg-accent/10"
                      : "border-ink/10 bg-canvas hover:border-accent/40"
                  )}
                  key={workspace.id}
                  onClick={async () => {
                    setSelectedWorkspaceId(workspace.id);
                    await loadWorkspaceData(workspace.id);
                  }}
                  type="button"
                >
                  <p className="font-medium text-ink">{workspace.name}</p>
                  <p className="mt-1 text-sm text-ink/60">{workspace.description || "No description"}</p>
                  <div className="mt-3 flex gap-2 text-xs text-ink/70">
                    <span>{workspace.member_count} members</span>
                    <span>{workspace.todo_count + workspace.in_progress_count + workspace.done_count} tasks</span>
                  </div>
                </button>
              ))
            ) : (
              <p className="rounded-3xl bg-canvas px-4 py-5 text-sm text-ink/60">Create your first workspace to start assigning tasks.</p>
            )}
          </div>
        </aside>

        <main className="space-y-6">
          <section className="rounded-xl2 border border-ink/10 bg-white/80 p-6 shadow-panel backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Focus board</p>
                <h2 className="mt-2 text-2xl font-semibold text-ink">{selectedWorkspace?.name ?? "Pick a workspace"}</h2>
              </div>
              {selectedWorkspace ? (
                <div className="flex gap-3 text-sm text-ink/70">
                  <span className="rounded-full bg-fog px-3 py-2">Todo {selectedWorkspace.todo_count}</span>
                  <span className="rounded-full bg-fog px-3 py-2">In Progress {selectedWorkspace.in_progress_count}</span>
                  <span className="rounded-full bg-fog px-3 py-2">Done {selectedWorkspace.done_count}</span>
                </div>
              ) : null}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {(["todo", "in_progress", "done"] as Task["status"][]).map((status) => (
                <div className="space-y-3 rounded-3xl bg-canvas p-4" key={status}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-ink">{statusLabels[status]}</h3>
                    <span className="text-xs uppercase tracking-[0.2em] text-ink/45">
                      {tasks.filter((task) => task.status === status).length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {tasks.filter((task) => task.status === status).length ? (
                      tasks
                        .filter((task) => task.status === status)
                        .map((task) => (
                          <article className="rounded-3xl border border-ink/10 bg-white p-4" key={task.id}>
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="font-medium text-ink">{task.title}</h4>
                                <p className="mt-1 text-sm text-ink/60">{task.description || "No description provided."}</p>
                              </div>
                              <span className={clsx("rounded-full px-2.5 py-1 text-xs font-medium", priorityTone[task.priority])}>
                                {task.priority}
                              </span>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink/55">
                              <span>Assignee: {task.assignee_name ?? "Unassigned"}</span>
                              <span>Due: {formatTimestamp(task.due_date)}</span>
                            </div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {(["todo", "in_progress", "done"] as Task["status"][]).map((nextStatus) => (
                                <button
                                  className={clsx(
                                    "rounded-full px-3 py-1.5 text-xs transition",
                                    nextStatus === task.status
                                      ? "bg-ink text-canvas"
                                      : "bg-fog text-ink/70 hover:bg-accent/10 hover:text-accentDark"
                                  )}
                                  key={nextStatus}
                                  onClick={() => void updateTaskStatus(task.id, nextStatus)}
                                  type="button"
                                >
                                  {statusLabels[nextStatus]}
                                </button>
                              ))}
                            </div>
                          </article>
                        ))
                    ) : (
                      <p className="rounded-3xl border border-dashed border-ink/10 px-4 py-6 text-sm text-ink/55">
                        No tasks in {statusLabels[status].toLowerCase()}.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
            <form className="rounded-xl2 border border-ink/10 bg-white/80 p-6 shadow-panel backdrop-blur" onSubmit={handleCreateTask}>
              <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Create task</p>
              <div className="mt-4 grid gap-3">
                <input
                  className="rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                  onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Ship notification center"
                  value={taskForm.title}
                />
                <textarea
                  className="min-h-28 rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                  onChange={(event) => setTaskForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Describe what done looks like"
                  value={taskForm.description}
                />
                <div className="grid gap-3 md:grid-cols-3">
                  <select
                    className="rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                    onChange={(event) => setTaskForm((current) => ({ ...current, priority: event.target.value as Task["priority"] }))}
                    value={taskForm.priority}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <select
                    className="rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                    onChange={(event) => setTaskForm((current) => ({ ...current, assigneeId: event.target.value }))}
                    value={taskForm.assigneeId}
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                    onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))}
                    type="datetime-local"
                    value={taskForm.dueDate}
                  />
                </div>
                <button
                  className="rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-canvas disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={!selectedWorkspaceId}
                  type="submit"
                >
                  Add task
                </button>
              </div>
            </form>

            <form className="rounded-xl2 border border-ink/10 bg-white/80 p-6 shadow-panel backdrop-blur" onSubmit={handleInviteMember}>
              <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Invite member</p>
              <div className="mt-4 space-y-3">
                <input
                  className="w-full rounded-2xl border border-ink/10 bg-canvas px-4 py-3 outline-none transition focus:border-accent"
                  onChange={(event) => setInviteEmail(event.target.value)}
                  placeholder="new.member@example.com"
                  type="email"
                  value={inviteEmail}
                />
                <button
                  className="rounded-2xl bg-pine px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={!selectedWorkspaceId}
                  type="submit"
                >
                  Add to workspace
                </button>
              </div>

              <div className="mt-6 space-y-3">
                {members.map((member) => (
                  <div className="flex items-center justify-between rounded-3xl bg-canvas px-4 py-3" key={member.id}>
                    <div>
                      <p className="font-medium text-ink">{member.name}</p>
                      <p className="text-sm text-ink/60">{member.email}</p>
                    </div>
                    <span className="rounded-full bg-fog px-3 py-1 text-xs uppercase tracking-[0.2em] text-ink/60">
                      {member.role}
                    </span>
                  </div>
                ))}
              </div>
            </form>
          </section>
        </main>

        <aside className="rounded-xl2 border border-ink/10 bg-white/80 p-5 shadow-panel backdrop-blur">
          <div>
            <p className="text-sm uppercase tracking-[0.25em] text-accentDark">Activity</p>
            <h2 className="mt-2 text-xl font-semibold text-ink">Live log</h2>
          </div>

          <div className="mt-5 space-y-3">
            {activities.length ? (
              activities.map((activity) => (
                <article className="rounded-3xl bg-canvas px-4 py-4" key={activity.id}>
                  <p className="text-sm font-medium text-ink">{activity.user_name}</p>
                  <p className="mt-1 text-sm text-ink/65">{activity.action.replace(".", " ")}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.18em] text-ink/45">
                    {formatTimestamp(activity.created_at)}
                  </p>
                </article>
              ))
            ) : (
              <p className="rounded-3xl bg-canvas px-4 py-6 text-sm text-ink/55">Workspace activity will appear here as your team makes changes.</p>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}