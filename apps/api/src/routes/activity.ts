import { Router } from "express";

import { pool } from "../db/pool";
import { assertMembership } from "./workspaces";

const router = Router();

router.get("/workspaces/:workspaceId/activity", async (request, response, next) => {
  try {
    await assertMembership(request.params.workspaceId, request.user!.id);
    const result = await pool.query(
      `
        SELECT
          a.id,
          a.workspace_id,
          a.entity_type,
          a.entity_id,
          a.action,
          a.details,
          a.created_at,
          u.id AS user_id,
          u.name AS user_name,
          u.email AS user_email
        FROM activity_logs a
        INNER JOIN users u ON u.id = a.user_id
        WHERE a.workspace_id = $1
        ORDER BY a.created_at DESC
        LIMIT 25
      `,
      [request.params.workspaceId]
    );

    return response.json({ activities: result.rows });
  } catch (error) {
    return next(error);
  }
});

export default router;