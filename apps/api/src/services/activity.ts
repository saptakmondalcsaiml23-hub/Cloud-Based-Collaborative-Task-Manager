import { pool } from "../db/pool";
import { getSocketServer } from "../socket";

type ActivityInput = {
  workspaceId: string;
  userId: string;
  entityType: string;
  entityId?: string | null;
  action: string;
  details?: Record<string, unknown>;
};

export async function logActivity(input: ActivityInput) {
  const result = await pool.query(
    `
      INSERT INTO activity_logs (workspace_id, user_id, entity_type, entity_id, action, details)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, workspace_id, user_id, entity_type, entity_id, action, details, created_at
    `,
    [
      input.workspaceId,
      input.userId,
      input.entityType,
      input.entityId ?? null,
      input.action,
      JSON.stringify(input.details ?? {})
    ]
  );

  getSocketServer()?.to(`workspace:${input.workspaceId}`).emit("workspace:refresh", {
    workspaceId: input.workspaceId,
    action: input.action
  });

  return result.rows[0];
}