export type User = {
  id: string;
  name: string;
  email: string;
  created_at: string;
};

export type WorkspaceSummary = {
  id: string;
  name: string;
  description: string;
  created_at: string;
  member_count: number;
  todo_count: number;
  in_progress_count: number;
  done_count: number;
};

export type WorkspaceMember = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "member";
  joined_at: string;
};

export type Task = {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  status: "todo" | "in_progress" | "done";
  priority: "low" | "medium" | "high";
  due_date: string | null;
  created_at: string;
  updated_at: string;
  creator_id: string;
  creator_name: string;
  assignee_id: string | null;
  assignee_name: string | null;
};

export type Activity = {
  id: string;
  workspace_id: string;
  entity_type: string;
  entity_id: string | null;
  action: string;
  details: Record<string, string | null>;
  created_at: string;
  user_id: string;
  user_name: string;
  user_email: string;
};