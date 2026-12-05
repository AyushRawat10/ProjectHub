import { useEffect, useState } from "react";
import { Link } from "react-router";
import AppHeader from "../components/layouts/AppHeader";
import Sidebar from "../components/layouts/Sidebar";
import StatCard from "../components/ui/StatCard";
import Button from "../components/ui/Button";

import { getDashboardData, type DashboardData } from "../services/dashboard.service";

import { useAuth } from "../context/AuthContext";


const Dashboard = () => {
  const { user } = useAuth();

  const [dashboardData, setDashboardData] = useState<DashboardData>({
    projects: [],
    tasks: [],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [activeTaskFilter, setActiveTaskFilter] = useState<"ALL" | "IN_PROGRESS" | "URGENT">("ALL");

  const [taskSearch, setTaskSearch] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const data = await getDashboardData();
        setDashboardData(data)
      } catch (err) {
        console.error("Failed to load dashboard:", err);
        setError("Unable to load dashboard data.");
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const totalProjects = dashboardData.projects.length;
  const totalTasks = dashboardData.tasks.length;
  const myTasks = dashboardData.tasks.filter(
    (task) => task.assignee_id === user?.id
  );

  const myInProgressTasks = myTasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;

  const myDueSoonTasks = myTasks.filter((task) => {
    if (!task.due_date || task.status === "DONE") return false;

    const dueDate = new Date(task.due_date);
    const today = new Date();
    const nextWeek = new Date();

    today.setHours(0, 0, 0, 0);
    nextWeek.setDate(today.getDate() + 7);
    nextWeek.setHours(23, 59, 59, 999);

    return dueDate >= today && dueDate <= nextWeek;
  }).length;

  const filteredTasks = dashboardData.tasks.filter((task) => {
    const matchesFilter = 
      activeTaskFilter === "ALL"
        ? true
        : activeTaskFilter === "IN_PROGRESS"
          ? task.status === "IN_PROGRESS"
          : task.priority === "URGENT";
      
      const matchesSearch = task.title
        .toLowerCase()
        .includes(taskSearch.toLowerCase());

      return matchesFilter && matchesSearch;
  });

  const upcomingTasks = dashboardData.tasks.filter((task) => {
    if (!task.due_date || task.status === "DONE") {
      return false;
    }

    const dueDate = new Date(task.due_date);
    const today = new Date();
    const nextWeek = new Date();

    today.setHours(0, 0, 0, 0);

    nextWeek.setDate(today.getDate() + 7);
    nextWeek.setHours(23, 59, 59, 999);
    
    return dueDate >= today && dueDate <= nextWeek;
  })
  .sort(
    (a, b) => 
      new Date(a.due_date!).getTime() -
      new Date(b.due_date!).getTime()
  )
  .slice(0, 5);

  const completedTasks = dashboardData.tasks.filter(
    (task) => task.status === "DONE"
  ).length;

  const pendingTasks = dashboardData.tasks.filter(
    (task) => task.status !== "DONE"
  ).length;

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-neutral">
      {/* ==================== TOP BAR ==================== */}
      <AppHeader pageTitle="Dashboard" />

      {/* ==================== APP LAYOUT ==================== */}
      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* ==================== SIDEBAR ==================== */}
        <Sidebar activePage="dashboard" />

        {/* ==================== MAIN CONTENT ==================== */}
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
            {/* Mobile navigation */}
            <div className="mb-6 flex items-center gap-2 overflow-x-auto lg:hidden">
              <MobileNavItem
                label="Dashboard"
                active
              />

              <MobileNavItem label="Projects" />

              <MobileNavItem label="My Tasks" />

              <MobileNavItem label="Members" />
            </div>

            {/* ==================== PAGE HEADER ==================== */}
            <section className="mb-8">
              <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    Workspace overview
                  </p>

                  <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                    Good morning, {user?.name || "User"}
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                    Here's what's happening across your projects and tasks.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/projects/new"
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-secondary transition-colors hover:bg-tertiary"
                  >
                    <PlusIcon />
                    New Project
                  </Link>

                  <Button variant="outline">
                    <FilterIcon />
                    Customize
                  </Button>
                </div>
              </div>
            </section>

            {/* ==================== STATS ==================== */}
            <section className="mb-9 grid gap-4 md:grid-cols-3">
              <StatCard
                label="Active Projects"
                value={totalProjects}
                description="Projects you're currently working on"
                icon={<FolderIcon />}
              />

              <StatCard
                label="My Tasks"
                value={myTasks.length}
                description={`${myInProgressTasks} in progress · ${myDueSoonTasks} due soon`}
                icon={<CheckSquareIcon />}
              />

              <StatCard
                label="Team Members"
                value="12"
                description="Across all your projects"
                icon={<UsersIcon />}
              />
            </section>

            {/* ==================== PROJECTS ==================== */}
            <section className="mb-9">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    Recent Projects
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Projects you've recently worked on.
                  </p>
                </div>

                <Link
                  to="/projects"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  View all →
                </Link>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {isLoading ? (
                  <p className="text-sm text-muted">
                    Loading your projects...
                  </p>
                ) : error ? (
                  <p className="text-sm text-red-600">
                    Failed to load projects.
                  </p>
                ) : dashboardData.projects.length === 0 ? (
                  <p className="text-sm text-muted">
                    No projects found. Create your first project to get started.
                  </p>
                ) : (
                  dashboardData.projects.slice(0, 3).map((project, index) => {
                    const projectTasks = dashboardData.tasks.filter(
                      (task) => task.project_id === project.id
                    );

                    const completedProjectTasks = projectTasks.filter(
                      (task) => task.status === "DONE"
                    ).length;

                    const progress = 
                      projectTasks.length > 0
                        ? Math.round(
                          (completedProjectTasks / projectTasks.length) * 100
                        )
                      : 0;
                    
                    const projectColors = [
                      "bg-primary",
                      "bg-secondary",
                      "bg-muted",
                    ];

                    return (
                      <ProjectCard
                        key={project.id}
                        id={project.id}
                        title={project.name}
                        description={
                          project.description || "No description provided."
                        }
                        members={`${project.owner_name} (owner)`}
                        tasks={`${projectTasks.length} tasks`}
                        progress={progress}
                        updated={new Date(project.updated_at).toLocaleDateString()}
                        color={projectColors[index % projectColors.length]}
                      />
                    );
                  })
                )}
              </div>
            </section>

            <section className="mb-9">
                <div className="mb-4">
                  <h2 className="font-display text-xl font-semibold">
                    Upcoming Deadlines
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Tasks due within the next 7 days.
                  </p>
                </div>

                <div className="overflow-hidden rounded-xl border border-line bg-panel">
                  {isLoading ? (
                    <p className="p-4 text-sm text-muted">
                      Loading upcoming deadlines...
                    </p>
                  ) : error ? (
                    <p className="p-4 text-sm text-red-600">
                      Failed to load upcoming deadlines.
                    </p>
                  ) : upcomingTasks.length === 0 ? (
                    <p className="p-4 text-sm text-muted">
                      No upcoming deadlines. You're all caught up!
                    </p>
                  ) : (
                    upcomingTasks.map((task) => {
                      const project = dashboardData.projects.find(
                        (project) => project.id === task.project_id
                      );

                      return (
                        <Link
                          key={task.id}
                          to={`/projects/${task.project_id}/tasks/${task.id}`}
                          className="flex flex-col gap-2 border-b border-line p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div>
                            <h3 className="text-sm font-medium text-neutral">
                              {task.title}
                            </h3>
                            <p className="mt-1 text-xs text-muted">
                              {project?.name || "Unknown project"}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-xs font-medium text-muted">
                              {task.priority}
                            </span>

                            <span className="text-xs font-medium text-primary">
                              {new Date(task.due_date!).toLocaleDateString()}
                            </span>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
            </section>

            {/* ==================== TASKS ==================== */}
            <section>
              <div className="mb-4">
                <h2 className="font-display text-xl font-semibold">
                  My Tasks
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Tasks assigned to you across your projects.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-line bg-panel">
                {/* Task controls */}
                <div className="flex flex-col gap-3 border-b border-line p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-1 overflow-x-auto">
                    <TaskFilter
                      label="All"
                      count={String(dashboardData.tasks.length)}
                      active={activeTaskFilter === "ALL"}
                      onClick={() => setActiveTaskFilter("ALL")}
                    />

                    <TaskFilter
                      label="In Progress"
                      count={String(
                        dashboardData.tasks.filter(
                          (task) => task.status === "IN_PROGRESS"
                        ).length
                      )}
                      active={activeTaskFilter === "IN_PROGRESS"}
                      onClick={() => setActiveTaskFilter("IN_PROGRESS")}
                    />

                    <TaskFilter
                      label="Urgent"
                      count={String(
                        dashboardData.tasks.filter(
                          (task) => task.priority === "URGENT"
                        ).length
                      )}
                      active={activeTaskFilter === "URGENT"}
                      onClick={() => setActiveTaskFilter("URGENT")}
                    />
                  </div>

                  <div className="flex h-9 min-w-0 items-center gap-2 rounded-lg border border-line bg-paper px-3 text-sm text-muted sm:w-56">
                    <SearchIcon />
                    <input 
                      type="text"
                      placeholder="Filter tasks..."
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      className="w-full bg-transparent text-sm text-neutral outline-none placeholder:text-muted"
                    />
                  </div>
                </div>

                {/* Desktop table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-180 text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
                        <th className="px-5 py-3 font-medium">
                          Task
                        </th>

                        <th className="px-4 py-3 font-medium">
                          Status
                        </th>

                        <th className="px-4 py-3 font-medium">
                          Priority
                        </th>

                        <th className="px-4 py-3 font-medium">
                          Project
                        </th>

                        <th className="px-5 py-3 text-right font-medium">
                          Due date
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {isLoading ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-6 text-center text-sm text-muted">
                            Loading tasks...
                          </td>
                        </tr>
                      ) : error ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-6 text-center text-sm text-red-600">
                            Failed to load tasks.
                          </td>
                        </tr>
                      ) : dashboardData.tasks.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-6 text-center text-sm text-muted">
                            No tasks found.
                          </td>
                        </tr>
                      ) : (
                        filteredTasks.slice(0, 5).map((task) => {
                          const project = dashboardData.projects.find(
                            (project) => project.id === task.project_id
                          );

                          const statusLabels: Record<string, string> = {
                            TODO: "To Do",
                            IN_PROGRESS: "In Progress", 
                            IN_REVIEW: "In Review",
                            DONE: "Done",
                          };

                          const dueDate = task.due_date
                            ? new Date(task.due_date).toLocaleDateString()
                            : "No due date";

                          return (
                            <TaskRow
                              key={task.id}
                              id={task.id.slice(0, 8)}
                              title={task.title}
                              status={statusLabels[task.status] || task.status}
                              priority={task.priority}
                              project={project?.name || "Unknown project"}
                              due={dueDate}
                              urgent={task.priority === "URGENT"}
                              completed={task.status === "DONE"}
                            />
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile task list */}
                <div className="divide-y divide-line md:hidden">
                  <MobileTask
                    title="Implement task filtering"
                    project="ProjectHub"
                    status="In Progress"
                    priority="High"
                    due="Today"
                  />

                  <MobileTask
                    title="Build project member list"
                    project="ProjectHub"
                    status="In Progress"
                    priority="Medium"
                    due="Tomorrow"
                  />

                  <MobileTask
                    title="Design developer news cards"
                    project="DevPulse"
                    status="In Review"
                    priority="Medium"
                    due="Oct 22"
                  />

                  <MobileTask
                    title="Update portfolio projects"
                    project="Portfolio"
                    status="Todo"
                    priority="Urgent"
                    due="Oct 24"
                  />
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between border-t border-line bg-paper/50 px-5 py-3 text-xs text-muted">
                  <span>5 of 8 tasks shown</span>

                  <Link
                    to="/tasks"
                    className="font-medium text-primary hover:underline"
                  >
                    View all tasks →
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

/* ============================================================
   SIDEBAR
   ============================================================ */

const MobileNavItem = ({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) => {
  return (
    <button
      type="button"
      className={`shrink-0 rounded-full px-4 py-2 text-sm ${
        active
          ? "bg-primary text-secondary"
          : "border border-line bg-panel text-muted"
      }`}
    >
      {label}
    </button>
  );
};

/* ============================================================
   PROJECT CARD
   ============================================================ */

type ProjectCardProps = {
  id: string;
  title: string;
  description: string;
  members: string;
  tasks: string;
  progress: number;
  updated: string;
  color: string;
};

const ProjectCard = ({
  id,
  title,
  description,
  members,
  tasks,
  progress,
  updated,
  color
}: ProjectCardProps) => {
  return (
    <Link
      to={`/projects/${id}`}
      className="group rounded-xl border border-line bg-panel p-5 transition-shadow hover:shadow-[0_8px_25px_rgba(2,61,61,0.08)]"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className={`h-2.5 w-2.5 rounded-full ${color}`}
          />

          <span className="text-xs font-medium uppercase tracking-wide text-muted">
            Project
          </span>
        </div>

        <span className="text-xs text-muted">
          {progress}%
        </span>
      </div>

      <h3 className="font-display text-lg font-semibold group-hover:text-primary">
        {title}
      </h3>

      <p className="mt-2 min-h-12 text-sm leading-6 text-muted">
        {description}
      </p>

      <div className="mt-5">
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary/70">
          <div
            className={`h-full rounded-full ${color}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span>{members}</span>
        <span>{tasks}</span>
        <span>{updated}</span>
      </div>
    </Link>
  );
};

/* ============================================================
   TASKS
   ============================================================ */

const TaskFilter = ({
  label,
  count,
  active = false,
  onClick,
}: {
  label: string;
  count: string;
  active?: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium ${
        active
          ? "bg-secondary text-tertiary"
          : "text-muted hover:bg-secondary/40"
      }`}
    >
      {label}{" "}
      <span className="ml-1 opacity-70">
        {count}
      </span>
    </button>
  );
};

type TaskRowProps = {
  id: string;
  title: string;
  status: string;
  priority: string;
  project: string;
  due: string;
  urgent?: boolean;
  completed?: boolean;
};

const TaskRow = ({
  id,
  title,
  status,
  priority,
  project,
  due,
  urgent = false,
  completed = false,
}: TaskRowProps) => {
  return (
    <tr className="border-b border-line last:border-0">
      <td className="px-5 py-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-primary">
            {id}
          </span>

          <span
            className={`text-sm ${
              completed ? "text-muted line-through" : ""
            }`}
          >
            {title}
          </span>
        </div>
      </td>

      <td className="px-4 py-4">
        <span className="flex items-center gap-2 text-xs">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "In Progress"
                ? "bg-primary"
                : status === "In Review"
                  ? "bg-secondary"
                  : status === "DONE"
                    ? "bg-primary"
                    : "bg-muted"
            }`}
          />

          {status}
        </span>
      </td>

      <td className="px-4 py-4">
        <span
          className={`text-xs font-medium ${
            urgent
              ? "text-red-600"
              : "text-muted"
          }`}
        >
          {priority}
        </span>
      </td>

      <td className="px-4 py-4 text-xs text-muted">
        {project}
      </td>

      <td
        className={`px-5 py-4 text-right text-xs ${
          due === "Today"
            ? "font-medium text-red-600"
            : "text-muted"
        }`}
      >
        {due}
      </td>
    </tr>
  );
};

const MobileTask = ({
  title,
  project,
  status,
  priority,
  due,
}: {
  title: string;
  project: string;
  status: string;
  priority: string;
  due: string;
}) => {
  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-medium">
            {title}
          </h3>

          <p className="mt-1 text-xs text-muted">
            {project}
          </p>
        </div>

        <span className="shrink-0 text-xs font-medium text-primary">
          {priority}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>{status}</span>
        <span>{due}</span>
      </div>
    </div>
  );
};

/* ============================================================
   ICONS
   ============================================================ */

const SearchIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4 shrink-0"
  >
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 5 5" />
  </svg>
);

const FolderIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H10l2 2h6.5A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-11Z" />
  </svg>
);

const CheckSquareIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="m8 12 2.5 2.5L16 9" />
  </svg>
);

const UsersIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20" />
    <circle cx="9.5" cy="7" r="3" />
    <path d="M17 11a3 3 0 1 0-1-5.8" />
    <path d="M21 20v-1.5a4 4 0 0 0-2.8-3.8" />
  </svg>
);

const PlusIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const FilterIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
);

export default Dashboard;