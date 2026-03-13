import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool";
import { createHttpError } from "../middleware/error-handler";
import { logActivity } from "../services/activity";

const router = Router();

const workspaceSchema = z.object({
  name: z.string().min(2).max(160),
  description: z.string().max(500).default("")
});

const addMemberSchema = z.object({
  email: z.string().email()
});

async function assertMembership(workspaceId: string, userId: string) {
  const membership = await pool.query(
    `
      SELECT workspace_id, user_id, role
      FROM workspace_members
      WHERE workspace_id = $1 AND user_id = $2
    `,
    [workspaceId, userId]
  );

  if (!membership.rowCount) {
    throw createHttpError(403, "You do not have access to this workspace.");
  }

  return membership.rows[0];
}

router.get("/", async (request, response, next) => {
  try {
    const result = await pool.query(
      `
        SELECT
          w.id,
          w.name,
          w.description,
          w.created_at,
          COUNT(DISTINCT wm2.user_id)::int AS member_count,
          COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'todo')::int AS todo_count,
          COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'in_progress')::int AS in_progress_count,
          COUNT(DISTINCT t.id) FILTER (WHERE t.status = 'done')::int AS done_count
        FROM workspaces w
        INNER JOIN workspace_members wm
          ON wm.workspace_id = w.id
        LEFT JOIN workspace_members wm2
          ON wm2.workspace_id = w.id
        LEFT JOIN tasks t
          ON t.workspace_id = w.id
        WHERE wm.user_id = $1
        GROUP BY w.id
        ORDER BY w.created_at DESC
      `,
      [request.user?.id]
    );

    return response.json({ workspaces: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (request, response, next) => {
  const client = await pool.connect();

  try {
    const data = workspaceSchema.parse(request.body);
    await client.query("BEGIN");

    const workspaceResult = await client.query(
      `
        INSERT INTO workspaces (name, description, created_by)
        VALUES ($1, $2, $3)
        RETURNING id, name, description, created_at
      `,
      [data.name, data.description, request.user?.id]
    );

    const workspace = workspaceResult.rows[0];

    await client.query(
      `
        INSERT INTO workspace_members (workspace_id, user_id, role)
        VALUES ($1, $2, 'owner')
      `,
      [workspace.id, request.user?.id]
    );

    await client.query("COMMIT");

    await logActivity({
      workspaceId: workspace.id,
      userId: request.user!.id,
      entityType: "workspace",
      entityId: workspace.id,
      action: "workspace.created",
      details: { name: workspace.name }
    });

    return response.status(201).json({ workspace });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

router.get("/:workspaceId/members", async (request, response, next) => {
  try {
    await assertMembership(request.params.workspaceId, request.user!.id);
    const result = await pool.query(
      `
        SELECT u.id, u.name, u.email, wm.role, wm.joined_at
        FROM workspace_members wm
        INNER JOIN users u ON u.id = wm.user_id
        WHERE wm.workspace_id = $1
        ORDER BY wm.joined_at ASC
      `,
      [request.params.workspaceId]
    );

    return response.json({ members: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/:workspaceId/members", async (request, response, next) => {
  try {
    const { email } = addMemberSchema.parse(request.body);
    await assertMembership(request.params.workspaceId, request.user!.id);

    const targetUser = await pool.query(
      "SELECT id, name, email FROM users WHERE email = $1",
      [email.toLowerCase()]
    );

    if (!targetUser.rowCount) {
      throw createHttpError(404, "User not found. Ask them to register first.");
    }

    const insertResult = await pool.query(
      `
        INSERT INTO workspace_members (workspace_id, user_id, role)
        VALUES ($1, $2, 'member')
        ON CONFLICT (workspace_id, user_id) DO NOTHING
        RETURNING workspace_id
      `,
      [request.params.workspaceId, targetUser.rows[0].id]
    );

    if (!insertResult.rowCount) {
      throw createHttpError(409, "That user is already a member of the workspace.");
    }

    await logActivity({
      workspaceId: request.params.workspaceId,
      userId: request.user!.id,
      entityType: "workspace_member",
      entityId: targetUser.rows[0].id,
      action: "workspace.member_added",
      details: {
        email: targetUser.rows[0].email,
        name: targetUser.rows[0].name
      }
    });

    return response.status(201).json({ member: targetUser.rows[0] });
  } catch (error) {
    return next(error);
  }
});

export { assertMembership };
export default router;