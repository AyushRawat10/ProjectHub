import { Link, UNSAFE_useScrollRestoration, useNavigate } from "react-router";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { getProjects } from "../services/project.service";
import { getProjectTasks, updateTask } from "../services/task.service";
import type { Task as ApiTask } from "../services/task.service";
import AppHeader from "../components/layouts/AppHeader";
import Sidebar from "../components/layouts/Sidebar";
import Badge from "../components/ui/Badge";

type TaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE";
type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

const statusLabels: Record<TaskStatus, string> = {
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};

const priorityLabels: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

const getDeadlineStatus = (dueDate: string | null) => {
  if (!dueDate) return "NO_DATE";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);

  if (due.getTime() < today.getTime()) {
    return "OVERDUE";
  }

  if (due.getTime() === today.getTime()) {
    return "TODAY";
  }

  return "UPCOMING";
}

function StatusBadge({ status }: { status: ApiTask["status"] }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-tertiary">
      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
      {statusLabels[status]}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: ApiTask["priority"] }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
        priority === "URGENT"
          ? "bg-secondary text-tertiary"
          : "bg-paper text-muted"
      }`}
    >
      {priorityLabels[priority]}
    </span>
  );
}

function TaskRow({
  task,
  projectName,
  onStatusChange,
  onPriorityChange,
  updatingTaskId,
}: {
  task: ApiTask;
  projectName: string;
  onStatusChange: (
    task: ApiTask,
    newStatus: ApiTask["status"]
  ) => void;
  onPriorityChange: (
    task: ApiTask,
    newPriority: ApiTask["priority"]
  ) => void
  updatingTaskId: string | null;
}) {
  const navigate = useNavigate();

  return (
    <div
      role="link"
      tabIndex={0}
      onClick={() => 
        navigate(`/projects/${task.project_id}/tasks/${task.id}`)
      }
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          navigate(`/projects/${task.project_id}/tasks/${task.id}`);
        }
      }}
      className={`group cursor-pointer block border-b border-line px-4 py-4 last:border-b-0 sm:px-5 transition-colors ${
        task.status === "DONE"
          ? "bg-green-50/50 hover:bg-green-50"
          : "hover:bg-secondary/25"
      }`}
    >
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_8rem_8rem_8rem] lg:items-center">
        {/* Task */}
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span className="font-mono text-[11px] text-muted">{task.id}</span>

            <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />

            <span className="text-xs text-muted">{projectName}</span>
          </div>

          <h3
            className={`truncate text-sm font-medium ${
              task.status === "DONE"
               ? "text-muted line-through"
               : "text-neutral group-hover:text-primary"
            }`}>
            <span className="inline-flex items-center gap-2">
              {task.status === "DONE" && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
                  <CheckIcon />
                </span>
              )}

              <span className={`truncate ${task.status === "DONE" ? "line-through" : ""}`}>
                {task.title}
              </span>
            </span>
          </h3>
        </div>

        {/* Status */}
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted lg:hidden">
            Status
          </p>
          <select
            value={task.status}
            onChange={(e) => 
              onStatusChange(
                task,
                e.target.value as ApiTask["status"]
              )
            }
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            disabled={updatingTaskId === task.id}
            className={`rounded-lg border border-line bg-paper px-2 py-1.5 text-xs font-medium text-neutral outline-none focus:border-primary ${
              updatingTaskId === task.id
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer"
            }`}
          >
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="DONE">Done</option>
          </select>
        </div>

        {/* Priority */}
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted lg:hidden">
            Priority
          </p>
          <select
            value={task.priority}
            disabled={updatingTaskId === task.id}
            onChange={(e) =>
              onPriorityChange(
                task,
                e.target.value as ApiTask["priority"]
              )
            }
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            className={`rounded-lg border border-line bg-paper px-2 py-1.5 text-xs font-medium text-neutral outline-none focus:border-primary ${
              updatingTaskId === task.id
                ? "cursor-not-allowed opacity-50"
                : "cursor-pointer"
            }`}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>

        {/* Due Date */}
        <div>
          <p className="mb-1 text-[10px] uppercase tracking-wider text-muted lg:hidden">
            Due
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">
              {task.due_date
                ? new Date(task.due_date).toLocaleDateString()
                : "No due date"}
            </span>

            {task.due_date && getDeadlineStatus(task.due_date) !== "NO_DATE" && (
              <span
                className={`rounded-full px-2 py-1 text-[10px] font-medium ${
                  getDeadlineStatus(task.due_date) === "OVERDUE"
                    ? "bg-red-100 text-red-700"
                    : getDeadlineStatus(task.due_date) === "TODAY"
                      ? "bg-orange-100 text-orange-700"
                      : "bg-green-100 text-green-700"
                }`}
              >
                {getDeadlineStatus(task.due_date) === "OVERDUE"
                  ? "Overdue"
                  : getDeadlineStatus(task.due_date) === "TODAY"
                    ? "Due Today"
                    : "Upcoming"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="m5 10 3 3 7-7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 6v4l2.5 1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M6 5h10M6 10h10M6 15h10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="3.5" cy="5" r="0.8" fill="currentColor" />
      <circle cx="3.5" cy="10" r="0.8" fill="currentColor" />
      <circle cx="3.5" cy="15" r="0.8" fill="currentColor" />
    </svg>
  );
}

const MyTasks = () => {
  const { user } = useAuth();

  const [tasks, setTasks] = useState<ApiTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null)
  
  const [projects, setProjects] = useState<Awaited<ReturnType<typeof getProjects>>>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE">("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | "LOW" | "MEDIUM" | "HIGH" | "URGENT">("ALL");

  const [sortBy, setSortBy] = useState<
    "overdue" | "due_asc" | "due_desc" | "priority" | "recent"
  >("overdue");

  useEffect(() => {
    const fetchMyTasks = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const projects = await getProjects();
        setProjects(projects);

        const taskResults = await Promise.all(
          projects.map((project) => getProjectTasks(project.id)),
        );

        const allTasks = taskResults.flat();

        const myTasks = allTasks.filter(
          (task) => task.assignee_id === user?.id,
        );

        setTasks(myTasks);
      } catch (err) {
        console.error("Failed to fetch tasks:", err);
        setError("Failed to load your tasks.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMyTasks();
  }, [user?.id]);

  const handleStatusChange = async (
    task: ApiTask,
    newStatus: ApiTask["status"]
  ) => {
    if (task.status === newStatus) return;

    try {
      setUpdatingTaskId(task.id);

      const updatedTask = await updateTask(
        task.project_id,
        task.id,
        { status: newStatus }
      );

      setTasks((prevTasks) => 
        prevTasks.map((item) => 
          item.id === updatedTask.id ? updatedTask : item
        )
      );
    } catch (err) {
      console.error("Failed to update task status:", err);
      setError("Failed to update task status. Please try again.");
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handlePriorityChange = async (
    task: ApiTask,
    newPriority: ApiTask["priority"]
  ) => {
    if (task.priority === newPriority) return;

    try {
      setUpdatingTaskId(task.id)

      const updatedTask = await updateTask(
        task.project_id,
        task.id,
        { priority: newPriority }
      );

      setTasks((prevTasks) => 
        prevTasks.map((item) => 
          item.id === updatedTask.id ? updatedTask : item
        )
      );
    } catch (error) {
      console.error("Failed to update task priority:", error);
      setError("Failed to update task priority. Please try again.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  const completedTasks = tasks.filter((task) => task.status === "DONE").length;

  const activeTasks = tasks.filter((task) => task.status !== "DONE").length;

  const urgentTasks = tasks.filter((task) => task.priority === "URGENT").length;

  const overdueTasks = tasks.filter(
    (task) => 
      task.status !== "DONE" &&
      getDeadlineStatus(task.due_date) === "OVERDUE"
  ).length;

  const dueTodayTasks = tasks.filter(
    (task) => 
      task.status !== "DONE" &&
      getDeadlineStatus(task.due_date) === "TODAY"
  ).length;

  const upcomingDeadlineTasks = tasks.filter(
    (task) => 
      task.status !== "DONE" &&
      getDeadlineStatus(task.due_date) === "UPCOMING"
  ).length;

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesStatus = 
      statusFilter === "ALL" || task.status === statusFilter;

    const matchesPriority = 
      priorityFilter === "ALL" || task.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === "overdue") {
      const aOverdue = 
        a.status !== "DONE" &&
        getDeadlineStatus(a.due_date) === "OVERDUE";

      const bOverdue = 
        b.status !== "DONE" &&
        getDeadlineStatus(b.due_date) === "OVERDUE";

      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;

      return (
        new Date(a.due_date || "9999-12-31").getTime() -
        new Date(b.due_date || "9999-12-31").getTime()
      );
    }

    if (sortBy === "due_asc" || sortBy === "due_desc") {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;

      const difference = 
        new Date(a.due_date).getTime() -
        new Date(b.due_date).getTime();

      return sortBy === "due_asc" ? difference : -difference;
    }

    if (sortBy === "priority") {
      const priorityOrder = {
        URGENT: 4,
        HIGH: 3,
        MEDIUM: 2,
        LOW: 1,
      };

      return priorityOrder[b.priority] - priorityOrder[a.priority];
    }

    return (
      new Date(b.created_at).getTime() - 
      new Date(a.created_at).getTime()
    );
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-neutral">
      <AppHeader pageTitle="My Tasks" />

      <div className="flex min-h-[calc(100vh-4rem)]">
        <Sidebar activePage="tasks" />

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {/* Page Header */}
            <section className="mb-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="mb-1 text-sm text-muted">Your assigned work</p>

                  <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                    My Tasks
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                    View and manage all tasks assigned to you across your
                    projects.
                  </p>
                </div>

                <div className="text-sm text-muted">
                  <span className="font-medium text-neutral">
                    {tasks.length}
                  </span>{" "}
                  total tasks
                </div>
              </div>
            </section>

            {/* Summary */}
            <section className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-muted">
                  <ListIcon />
                  <span className="text-xs font-medium">Total Tasks</span>
                </div>

                <p className="text-2xl font-semibold">{tasks.length}</p>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-muted">
                  <ClockIcon />
                  <span className="text-xs font-medium">Active Tasks</span>
                </div>

                <p className="text-2xl font-semibold">{activeTasks}</p>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-muted">
                  <CheckIcon />
                  <span className="text-xs font-medium">Completed</span>
                </div>

                <p className="text-2xl font-semibold">{completedTasks}</p>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-red-600">
                  <ClockIcon />
                  <span className="text-xs font-medium">
                    Overdue
                  </span>
                </div>

                <p className="text-2xl font-semibold text-red-600">
                  {overdueTasks}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-orange-600">
                  <ClockIcon />
                  <span className="text-xs font-medium">
                    Due Today
                  </span>
                </div>

                <p className="text-2xl font-semibold text-orange-600">
                  {dueTodayTasks}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-panel p-4">
                <div className="mb-3 flex items-center gap-2 text-green-600">
                  <ClockIcon />
                  <span className="text-xs font-medium">
                    Upcoming
                  </span>
                </div>

                <p className="text-2xl font-semibold text-green-600">
                  {upcomingDeadlineTasks}
                </p>
              </div>
            </section>

            {/* Task List */}
            <section className="overflow-hidden rounded-2xl border border-line bg-panel">
              <div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold">
                      Assigned Tasks
                    </h2>

                    <p className="mt-1 text-xs text-muted">
                      Tasks currently assigned to you
                    </p>
                  </div>

                  {urgentTasks > 0 && (
                    <Badge
                      variant="default"
                      className="w-fit px-2.5 py-1 text-[11px]"
                    >
                      {urgentTasks} urgent
                    </Badge>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 rounded-lg border border-line bg-paper px-3 text-sm outline-none focus:border-primary"
                  />

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                    className="h-10 rounded-lg border border-line bg-paper px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="DONE">Done</option>
                  </select>

                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
                    className="h-10 rounded-lg border border-line bg-paper px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="h-10 rounded-lg border border-line bg-paper px-3 text-sm outline-none focus:border-primary"
                  >
                    <option value="overdue">Overdue First</option>
                    <option value="due_asc">Due Date (Earliest)</option>
                    <option value="due_desc">Due Date (Latest)</option>
                    <option value="priority">Priority (Highest)</option>
                    <option value="recent">Recently Created</option>
                  </select>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("ALL");
                      setPriorityFilter("ALL");
                      setSortBy("overdue");
                    }}
                    className="text-xs font-medium text-primary transition-colors hover:text-tertiary hover:underline"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>

              {/* Table Header */}
              <div className="hidden grid-cols-[minmax(0,1fr)_8rem_8rem_8rem] gap-3 border-b border-line bg-paper/60 px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted lg:grid">
                <span>Task</span>
                <span>Status</span>
                <span>Priority</span>
                <span>Due</span>
              </div>

              {isLoading ? (
                <p className="p-5 text-sm text-muted">
                  Loading your tasks...
                </p>
              ) : error ? (
                <p className="p-5 text-sm text-red-600">
                  {error}
                </p>
              ) : sortedTasks.length === 0 ? (
                <p className="p-5 text-sm text-muted">
                  No tasks match your search or selected filters.
                </p>
              ) : (
                sortedTasks.map((task) => {
                  const project = projects.find(
                    (project) => project.id === task.project_id
                  );

                  return (
                    <TaskRow
                      key={task.id}
                      task={task}
                      projectName={project?.name || "Unknown project"}
                      onPriorityChange={handlePriorityChange}
                      onStatusChange={handleStatusChange}
                      updatingTaskId={updatingTaskId}
                    />
                  )
                })
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default MyTasks;
