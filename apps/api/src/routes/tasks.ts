import { Router } from "express";
import { z } from "zod";

import { pool } from "../db/pool";
import { createHttpError } from "../middleware/error-handler";
import { logActivity } from "../services/activity";
import { assertMembership } from "./workspaces";

const router = Router();

const createTaskSchema = z.object({
  title: z.string().min(2).max(180),
  description: z.string().max(1000).default(""),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium")
});

const updateTaskSchema = z.object({
  title: z.string().min(2).max(180).optional(),
  description: z.string().max(1000).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  priority: z.enum(["low", "medium", "high"]).optional()
});

router.get("/workspaces/:workspaceId/tasks", async (request, response, next) => {
  try {
    await assertMembership(request.params.workspaceId, request.user!.id);
    const result = await pool.query(
      `
        SELECT
          t.id,
          t.workspace_id,
          t.title,
          t.description,
          t.status,
          t.priority,
          t.due_date,
          t.created_at,
          t.updated_at,
          creator.id AS creator_id,
          creator.name AS creator_name,
          assignee.id AS assignee_id,
          assignee.name AS assignee_name
        FROM tasks t
        INNER JOIN users creator ON creator.id = t.created_by
        LEFT JOIN users assignee ON assignee.id = t.assignee_id
        WHERE t.workspace_id = $1
        ORDER BY t.updated_at DESC
      `,
      [request.params.workspaceId]
    );

    return response.json({ tasks: result.rows });
  } catch (error) {
    return next(error);
  }
});

router.post("/workspaces/:workspaceId/tasks", async (request, response, next) => {
  try {
    const data = createTaskSchema.parse(request.body);
    await assertMembership(request.params.workspaceId, request.user!.id);

    if (data.assigneeId) {
      await assertMembership(request.params.workspaceId, data.assigneeId);
    }

    const result = await pool.query(
      `
        INSERT INTO tasks (workspace_id, title, description, assignee_id, due_date, priority, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, workspace_id, title, description, status, priority, due_date, created_at, updated_at, assignee_id
      `,
      [
        request.params.workspaceId,
        data.title,
        data.description,
        data.assigneeId ?? null,
        data.dueDate ?? null,
        data.priority,
        request.user!.id
      ]
    );

    const task = result.rows[0];

    await logActivity({
      workspaceId: request.params.workspaceId,
      userId: request.user!.id,
      entityType: "task",
      entityId: task.id,
      action: "task.created",
      details: {
        title: task.title,
        assigneeId: task.assignee_id,
        priority: task.priority
      }
    });

    return response.status(201).json({ task });
  } catch (error) {
    return next(error);
  }
});

router.patch("/tasks/:taskId", async (request, response, next) => {
  try {
    const data = updateTaskSchema.parse(request.body);
    const taskResult = await pool.query(
      `
        SELECT id, workspace_id, title, description, status, assignee_id, due_date, priority
        FROM tasks
        WHERE id = $1
      `,
      [request.params.taskId]
    );

    const existing = taskResult.rows[0];
    if (!existing) {
      throw createHttpError(404, "Task not found.");
    }

    await assertMembership(existing.workspace_id, request.user!.id);
    if (data.assigneeId) {
      await assertMembership(existing.workspace_id, data.assigneeId);
    }

    const nextTask = {
      title: data.title ?? existing.title,
      description: data.description ?? existing.description,
      status: data.status ?? existing.status,
      assigneeId: data.assigneeId === undefined ? existing.assignee_id : data.assigneeId,
      dueDate: data.dueDate === undefined ? existing.due_date : data.dueDate,
      priority: data.priority ?? existing.priority
    };

    const updated = await pool.query(
      `
        UPDATE tasks
        SET title = $2,
            description = $3,
            status = $4,
            assignee_id = $5,
            due_date = $6,
            priority = $7
        WHERE id = $1
        RETURNING id, workspace_id, title, description, status, assignee_id, due_date, priority, updated_at
      `,
      [
        request.params.taskId,
        nextTask.title,
        nextTask.description,
        nextTask.status,
        nextTask.assigneeId,
        nextTask.dueDate,
        nextTask.priority
      ]
    );

    const task = updated.rows[0];
    await logActivity({
      workspaceId: existing.workspace_id,
      userId: request.user!.id,
      entityType: "task",
      entityId: task.id,
      action: "task.updated",
      details: {
        title: task.title,
        status: task.status,
        assigneeId: task.assignee_id,
        priority: task.priority
      }
    });

    return response.json({ task });
  } catch (error) {
    return next(error);
  }
});

export default router;