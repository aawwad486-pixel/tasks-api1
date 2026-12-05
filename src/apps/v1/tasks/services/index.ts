import { randomUUID } from "node:crypto";
import { ErrorCodeEnum, GlobalError } from "@/shared/errors";
import type { TCreateTask, TListTasksQuery, TPage, TTask, TUpdateTask } from "../@types";

// In-memory store: light on purpose (no database). The data resets when the container restarts.
export class TaskService {
  private readonly tasks = new Map<string, TTask>();

  constructor(private readonly now: () => Date = () => new Date()) {}

  list(query: TListTasksQuery): TPage<TTask> {
    const all = [...this.tasks.values()]
      .filter((t) => query.done === undefined || t.done === query.done)
      .reverse(); // newest first
    const start = (query.page - 1) * query.limit;
    return {
      items: all.slice(start, start + query.limit),
      pageInfo: {
        page: query.page,
        limit: query.limit,
        total: all.length,
        totalPages: Math.ceil(all.length / query.limit),
      },
    };
  }

  get(id: string): TTask {
    const task = this.tasks.get(id);
    if (!task) throw new GlobalError(ErrorCodeEnum.TASK_NOT_FOUND, 404, { id });
    return task;
  }

  create(input: TCreateTask): TTask {
    const at = this.now().toISOString();
    const task: TTask = {
      id: randomUUID(),
      title: input.title,
      description: input.description ?? null,
      done: false,
      createdAt: at,
      updatedAt: at,
    };
    this.tasks.set(task.id, task);
    return task;
  }

  update(id: string, patch: TUpdateTask): TTask {
    const current = this.get(id);
    const next: TTask = {
      ...current,
      title: patch.title ?? current.title,
      description: patch.description === undefined ? current.description : patch.description,
      done: patch.done ?? current.done,
      updatedAt: this.now().toISOString(),
    };
    this.tasks.set(id, next);
    return next;
  }

  remove(id: string): { id: string } {
    this.get(id);
    this.tasks.delete(id);
    return { id };
  }
}
