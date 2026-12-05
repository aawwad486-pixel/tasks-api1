import { Router } from "express";
import { validate } from "@/shared/middlewares/validate";
import { createTaskSchema, listTasksQuerySchema, taskIdSchema, updateTaskSchema } from "../@types";
import { tasksController } from "../controllers";
import type { TaskService } from "../services";

// Mounted at /api/v1/tasks.
export function createTasksRouter(service: TaskService): Router {
  const c = tasksController(service);
  const router = Router();

  router.get("/", validate("query", listTasksQuerySchema), c.list);
  router.post("/", validate("body", createTaskSchema), c.create);
  router.get("/:id", validate("params", taskIdSchema), c.get);
  router.patch(
    "/:id",
    validate("params", taskIdSchema),
    validate("body", updateTaskSchema),
    c.update,
  );
  router.delete("/:id", validate("params", taskIdSchema), c.remove);

  return router;
}
