import type { Request, Response } from "express";
import { inputOf } from "@/shared/middlewares/validate";
import { sendSuccess } from "@/shared/utils/response";
import type { TCreateTask, TListTasksQuery, TTaskId, TUpdateTask } from "../@types";
import type { TaskService } from "../services";

type THandler = (req: Request, res: Response) => void;

// Thin controllers: read the validated input, call the service, send the envelope.
export function tasksController(
  service: TaskService,
): Record<"list" | "get" | "create" | "update" | "remove", THandler> {
  return {
    list: (_req, res) => sendSuccess(res, service.list(inputOf<TListTasksQuery>(res, "query"))),
    get: (_req, res) => sendSuccess(res, service.get(inputOf<TTaskId>(res, "params").id)),
    create: (_req, res) => sendSuccess(res, service.create(inputOf<TCreateTask>(res, "body")), 201),
    update: (_req, res) => {
      const { id } = inputOf<TTaskId>(res, "params");
      sendSuccess(res, service.update(id, inputOf<TUpdateTask>(res, "body")));
    },
    remove: (_req, res) => sendSuccess(res, service.remove(inputOf<TTaskId>(res, "params").id)),
  };
}
