import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Sidebar from "../components/layouts/Sidebar";
import Button from "../components/ui/Button";
import AppHeader from "../components/layouts/AppHeader";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import Input from "../components/ui/Input";

import {
  getProjectById,
  updateProject,
  deleteProject,
  type Project,
} from "../services/project.service";
import {
  addProjectMember,
  getProjectMembers,
  removeProjectMember,
  updateProjectMemberRole,
  type ProjectMember,
} from "../services/project-member.service";
import { getProjectTasks, type Task } from "../services/task.service";
import {
  searchAvailableUsers,
  type AvailableUser,
} from "../services/user.service";
import { useAuth } from "../context/AuthContext";

import CreateTaskModal from "../components/ui/CreateTaskModal";
import useCreateTask from "../hooks/useCreateTask";

const ProjectDetails = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [editError, setEditError] = useState("");

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);

  const [isTeamMenuOpen, setIsTeamMenuOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState<
    "ALL" | "ADMIN" | "MEMBER"
  >("ALL");

  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [addingMember, setAddingMember] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);

  const [showAllTasks, setShowAllTasks] = useState(false);

  const refreshTasks = async () => {
    if (!projectId) return;

    try {
      setTasksLoading(true);

      const data = await getProjectTasks(projectId);
      setTasks(data);
    } catch {
      setTasks([]);
    } finally {
      setTasksLoading(false);
    }
  };

  const {
    showCreateTaskModal,
    setShowCreateTaskModal,
    newTask,
    setNewTask,
    createTaskError,
    creatingTask,
    openCreateTaskModal,
    handleCreateTask,
  } = useCreateTask(projectId, refreshTasks);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.status === "DONE").length;
  const inProgressTasks = tasks.filter(
    (task) => task.status === "IN_PROGRESS",
  ).length;

  const progressPercentage =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  useEffect(() => {
    if (!projectId) {
      setError("Project ID is missing");
      setLoading(false);
      return;
    }

    const loadProject = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProjectById(projectId);

        setProject(data);
      } catch {
        setError("Failed to load project.");
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [projectId]);

  useEffect(() => {
    if (!projectId) {
      setMembersLoading(false);
      return;
    }

    const loadMembers = async () => {
      try {
        setMembersLoading(true);

        const data = await getProjectMembers(projectId);

        setMembers(data);
      } catch {
        setMembers([]);
      } finally {
        setMembersLoading(false);
      }
    };

    loadMembers();
  }, [projectId]);

  useEffect(() => {
    if (!projectId) {
      setTasksLoading(false);
      return;
    }

    const loadTasks = async () => {
      try {
        setTasksLoading(true);

        const data = await getProjectTasks(projectId);

        setTasks(data);
      } catch {
        setTasks([]);
      } finally {
        setTasksLoading(false);
      }
    };

    loadTasks();
  }, [projectId]);

  useEffect(() => {
    if (!isInviteModalOpen || !projectId || userSearch.trim().length < 2) {
      setAvailableUsers([]);
      setSearchLoading(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setInviteError("");

        const users = await searchAvailableUsers(projectId, userSearch.trim());

        setAvailableUsers(users);
      } catch {
        setAvailableUsers([]);
        setInviteError("Failed to search users. Please try again.");
      } finally {
        setSearchLoading(false);
      }
    }, 400);

    return () => clearTimeout(timeoutId);
  }, [isInviteModalOpen, projectId, userSearch]);

  const handleAddMember = async () => {
    if (!projectId || !selectedUserId) {
      return;
    }

    try {
      setAddingMember(true);
      setInviteError("");
      setInviteSuccess("");

      await addProjectMember(projectId, selectedUserId);

      const updatedMembers = await getProjectMembers(projectId);
      setMembers(updatedMembers);

      setAvailableUsers([]);
      setSelectedUserId("");
      setUserSearch("");
      setInviteSuccess("Member added successfully!");
    } catch (error) {
      console.error("Failed to add project member:", error);
      setInviteError("Failed to add member. Please try again.");
    } finally {
      setAddingMember(false);
    }
  };

  const handleUpdateProject = async () => {
    if (!projectId || !project) return;

    if (!editName.trim()) {
      setEditError("Project name is required.");
      return;
    }

    try {
      setSavingProject(true);
      setEditError("");

      const updatedProject = await updateProject(projectId, {
        name: editName.trim(),
        description: editDescription.trim(),
      });

      setProject((prev) =>
        prev ? { ...prev, ...updatedProject } : updatedProject,
      );

      setIsEditModalOpen(false);
    } catch (error) {
      console.error("Failed to update project:", error);
      setEditError("Failed to update project. Please try again.");
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!projectId) return;

    try {
      setDeletingProject(true);
      setDeleteError("");

      await deleteProject(projectId);

      navigate("/projects", {
        replace: true,
        state: {
          message: "Project deleted successfully.",
        },
      });
    } catch (error) {
      console.error("Failed to delete project:", error);
      setDeleteError("Failed to delete project. Please try again.");
    } finally {
      setDeletingProject(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!projectId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to remove this member from the project?",
    );

    if (!confirmed) {
      return;
    }

    try {
      setRemovingMemberId(userId);

      await removeProjectMember(projectId, userId);

      const updateMembers = await getProjectMembers(projectId);
      setMembers(updateMembers);
    } catch (error) {
      console.error("Failed to remove project member:", error);
      window.alert("Failed to remove member. Please try again.");
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleUpdateMemberRole = async (
    userId: string,
    role: "ADMIN" | "MEMBER",
  ) => {
    if (!projectId) {
      return;
    }

    try {
      setRemovingMemberId(userId);
      setError("");

      await updateProjectMemberRole(projectId, userId, role);

      const updatedMembers = await getProjectMembers(projectId);
      setMembers(updatedMembers);
    } catch (error) {
      console.error("Failed to update member role:", error);
      window.alert("Failed to update member role. Please try again.");
    } finally {
      setRemovingMemberId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <p className="text-sm text-muted">Loading project...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper px-4">
        <div className="text-center">
          <h1 className="font-display text-xl font-semibold">
            Project not found
          </h1>

          <p className="mt-2 text-sm text-muted">
            {error || "The requested project could not be found."}
          </p>

          <Link
            to="/projects"
            className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-secondary"
          >
            Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const otherMembers = members.filter(
    (member) => member.id !== project?.owner_id,
  );

  const totalTeamMembers = otherMembers.length + (project ? 1 : 0);

  const adminCount = otherMembers.filter(
    (member) => member.role === "ADMIN",
  ).length;

  const regularMemberCount = otherMembers.filter(
    (member) => member.role !== "ADMIN",
  ).length;

  const isProjectOwner = project?.owner_id === user?.id;

  const currentUserRole = isProjectOwner
    ? "OWNER"
    : members.find((member) => member.id === user?.id)?.role;

  const canInviteMembers = 
    currentUserRole === "OWNER" || currentUserRole === "ADMIN";
  
  const canChangeMemberRoles = currentUserRole === "OWNER";

  const canRemoveMember = (memberRole: "ADMIN" | "MEMBER") => {
    return (
      isProjectOwner ||
      (currentUserRole === "ADMIN" && memberRole === "MEMBER")
    )
  }

  const filteredMembers = otherMembers.filter((member) => {
    const matchesSearch = member.name
      .toLowerCase()
      .includes(memberSearch.toLowerCase());

    const matchesRole = 
      memberRoleFilter === "ALL" || 
      member.role === memberRoleFilter;

    return matchesSearch && matchesRole;
  });

  return (
    <div className="min-h-screen overflow-x-hidden bg-paper text-neutral">
      {/* ======================================================
          TOP BAR
      ====================================================== */}

      <AppHeader pageTitle={project.name} />

      {/* ======================================================
          APP LAYOUT
      ====================================================== */}

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* ====================================================
            SIDEBAR
        ==================================================== */}

        <Sidebar
          activePage="projects"
          project={{
            name: project.name,
            id: project.id,
            currentView: "overview",
          }}
        />

        {/* ====================================================
            MAIN
        ==================================================== */}

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {/* Mobile breadcrumb */}

            <div className="mb-5 flex items-center gap-2 text-sm text-muted lg:hidden">
              <Link to="/projects" className="hover:text-neutral">
                Projects
              </Link>

              <ChevronRightIcon />

              <span className="font-medium text-neutral">{project.name}</span>
            </div>

            {/* ==================================================
                PROJECT HEADER
            ================================================== */}

            <section className="rounded-xl border border-line bg-panel p-5 sm:p-6">
              <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
                {/* Project information */}

                <div className="flex min-w-0 items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-semibold text-secondary">
                    PH
                  </div>

                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                        {project.name}
                      </h1>
                    </div>

                    <p className="max-w-2xl text-sm leading-6 text-muted sm:text-base">
                      {project.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
                      <span className="flex items-center gap-1.5">
                        <UserSmallIcon />
                        Owner:{" "}
                        <strong className="font-medium text-neutral">
                          {project.owner_name}
                        </strong>
                      </span>

                      <span className="font-mono">ID: {project.id}</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    to={`/projects/${project.id}/board`}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-secondary hover:bg-tertiary"
                  >
                    <BoardIcon />
                    Open Board
                  </Link>

                  {project.owner_id === user?.id && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditName(project.name);
                        setEditDescription(project.description || "");
                        setEditError("");
                        setIsEditModalOpen(true);
                      }}
                    >
                      <EditIcon />
                      Edit Project
                    </Button>
                  )}
                </div>
              </div>
            </section>

            {/* ==================================================
                PROJECT NAVIGATION
            ================================================== */}

            <nav className="my-5 flex gap-1 overflow-x-auto border-b border-line">
              <ProjectTab label="Overview" active />

              <Link
                to={`/projects/${project.id}/board`}
                className="flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm text-muted hover:text-neutral"
              >
                <BoardIcon />
                Board
              </Link>

              <ProjectTab label="Members" count={members.length} />
            </nav>

            {/* ==================================================
                CONTENT GRID
            ================================================== */}

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
              {/* =================================================
                  LEFT COLUMN
              ================================================= */}

              <div className="min-w-0 space-y-5">
                {/* Task progress */}

                <section className="rounded-xl border border-line bg-panel p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-semibold">
                        Project Progress
                      </h2>

                      <p className="mt-1 text-sm text-muted">
                        Overall task completion status.
                      </p>
                    </div>

                    <span className="text-2xl font-semibold text-primary">
                      {progressPercentage}%
                    </span>
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-paper p-3">
                      <p className="text-xl font-semibold">{totalTasks}</p>
                      <p className="mt-1 text-xs text-muted">Total Tasks</p>
                    </div>

                    <div className="rounded-lg bg-paper p-3">
                      <p className="text-xl font-semibold text-primary">
                        {completedTasks}
                      </p>
                      <p className="mt-1 text-xs text-muted">Completed</p>
                    </div>

                    <div className="rounded-lg bg-paper p-3">
                      <p className="text-xl font-semibold">{inProgressTasks}</p>
                      <p className="mt-1 text-xs text-muted">In Progress</p>
                    </div>
                  </div>
                </section>

                {/* Active tasks */}

                <section className="rounded-xl border border-line bg-panel">
                  <div className="flex items-center justify-between border-b border-line p-5">
                    <div>
                      <h2 className="font-display text-lg font-semibold">
                        Active Tasks
                      </h2>

                      <p className="mt-1 text-sm text-muted">
                        Work currently happening in this project.
                      </p>
                    </div>

                    <Link
                      to={`/projects/${project.id}/board`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      View Board →
                    </Link>
                  </div>

                  <div className="divide-y divide-line">
                    {tasksLoading ? (
                      <div className="p-5">
                        <p className="text-sm text-muted">Loading tasks...</p>
                      </div>
                    ) : tasks.length === 0 ? (
                      <div className="p-5">
                        <p className="text-sm text-muted">
                          No tasks have been created yet.
                        </p>
                      </div>
                    ) : (
                      (showAllTasks ? tasks : tasks.slice(0, 3)).map((task) => {
                        const isOverdue =
                          task.due_date &&
                          task.status !== "DONE" &&
                          new Date(task.due_date) < new Date();

                        return (
                          <Link
                            key={task.id}
                            to={`/projects/${project.id}/tasks/${task.id}`}
                            className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-paper/60 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <div className="mb-1 flex flex-wrap items-center gap-2">
                                <Badge variant="muted">{task.priority}</Badge>

                                <Badge variant="default" className="capitalize">
                                  {task.status
                                    .replaceAll("_", " ")
                                    .toLowerCase()}
                                </Badge>
                              </div>

                              <p className="truncate text-sm font-medium">
                                {task.title}
                              </p>
                            </div>

                            <div className="flex shrink-0 flex-col gap-1 text-xs text-muted sm:items-end">
                              <span>{task.assignee_name ?? "Unassigned"}</span>

                              <span
                                className={
                                  isOverdue ? "font-semibold text-red-600" : ""
                                }
                              >
                                {task.due_date
                                  ? isOverdue
                                    ? `Overdue: ${new Date(task.due_date).toLocaleDateString()}`
                                    : `Due: ${new Date(task.due_date).toLocaleDateString()}`
                                  : "No due date"}
                              </span>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  {tasks.length > 5 && (
                    <div className="border-t border-line p-4">
                      <button
                        type="button"
                        onClick={() => setShowAllTasks((prev) => !prev)}
                        className="flex w-full items-center justify-center rounded-lg border border-line py-2.5 text-sm font-medium hover:bg-secondary/30"
                      >
                        {showAllTasks ? "Show less ↑" : "View all tasks ↓"}
                      </button>
                    </div>
                  )}
                </section>

                {/* Activity */}

                <section className="rounded-xl border border-line bg-panel">
                  <div className="border-b border-line p-5">
                    <h2 className="font-display text-lg font-semibold">
                      Recent Activity
                    </h2>

                    <p className="mt-1 text-sm text-muted">
                      Recent changes made in this project.
                    </p>
                  </div>

                  <div className="p-5">
                    <p className="text-sm text-muted">
                      Recent activity will appear here once activity tracking is
                      connected.
                    </p>
                  </div>
                </section>
              </div>

              {/* =================================================
                  RIGHT COLUMN
              ================================================= */}

              <aside className="space-y-5">
                {/* Project Details */}

                <section className="rounded-xl border border-line bg-panel p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold">
                      Project Details
                    </h2>

                    {project.owner_id === user?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError("");
                          setIsDeleteModalOpen(true);
                        }}
                        className="text-xs font-medium text-red-600 transition-colors hover:text-red-700"
                        aria-label="Project options"
                      >
                        Delete Project
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <DetailRow label="Owner ID" value={project.owner_id} mono />

                    <DetailRow
                      label="Created"
                      value={new Date(project.created_at).toLocaleDateString()}
                    />

                    <DetailRow
                      label="Updated"
                      value={new Date(project.updated_at).toLocaleDateString()}
                    />

                    <DetailRow label="Project ID" value={project.id} mono />
                  </div>
                </section>

                {/* Members */}

                <section className="rounded-xl border border-line bg-panel p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold">Team</h2>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setIsTeamMenuOpen((prev) => !prev)}
                        className="text-sm font-medium text-primary hover:underline"
                        aria-label="Team options"
                        aria-expanded={isTeamMenuOpen}
                      >
                        <MoreIcon />
                      </button>

                      {isTeamMenuOpen && (
                        <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-lg border border-line bg-panel p-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => {
                              setIsTeamMenuOpen(false);
                              setIsManageMembersOpen(true);
                            }}
                            className="w-full rounded-md px-3 py-2 text-left text-sm text-neutral hover:bg-paper"
                          >
                            Manage Members
                          </button>

                          {canInviteMembers && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsTeamMenuOpen(false);
                                setIsInviteModalOpen(true);
                                setUserSearch("");
                                setAvailableUsers([]);
                                setSelectedUserId("");
                                setInviteError("");
                                setInviteSuccess("");
                              }}
                              className="w-full rounded-md px-3 py-2 text-left text-sm text-neutral hover:bg-paper"
                            >
                              Invite Member
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mb-4 grid grid-cols-3 gap-2">
                    <div className="rounded-lg border border-line bg-paper p-3">
                      <p className="text-xs text-muted">Total</p>
                      <p className="mt-1 text-xl font-semibold text-primary">
                        {totalTeamMembers}
                      </p>
                    </div>

                    <div className="rounded-lg border border-line bg-paper p-3">
                      <p className="text-xs text-muted">Admins</p>
                      <p className="mt-1 text-xl font-semibold text-primary">
                        {adminCount}
                      </p>
                    </div>

                    <div className="rounded-lg border border-line bg-paper p-3">
                      <p className="text-xs text-muted">Members</p>
                      <p className="mt-1 text-xl font-semibold text-primary">
                        {regularMemberCount}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {membersLoading ? (
                      <p className="text-sm text-muted">Loading members...</p>
                    ) : (
                      <>
                        {project && (
                          <Member
                            key={`owner-${project.id}`}
                            initials={project.owner_name
                              .split(" ")
                              .map((word) => word[0])
                              .slice(0, 2)
                              .join("")
                              .toUpperCase()}
                            name={project.owner_name}
                            role="Owner"
                          />
                        )}

                        {members.filter(
                          (member) => member.id !== project?.owner_id,
                        ).length === 0 ? (
                          <p className="text-sm text-muted">
                            No other members have been added yet.
                          </p>
                        ) : (
                          members
                            .filter((member) => member.id !== project?.owner_id)
                            .map((member) => (
                              <Member
                                key={member.id}
                                initials={member.name
                                  .split(" ")
                                  .map((word) => word[0])
                                  .slice(0, 2)
                                  .join("")
                                  .toUpperCase()}
                                name={member.name}
                                role={
                                  member.role === "ADMIN" ? "Admin" : "Member"
                                }
                              />
                            ))
                        )}
                      </>
                    )}
                  </div>

                  {canInviteMembers && (
                    <Button
                      variant="secondary"
                      className="mt-5 w-full"
                      onClick={() => {
                        setIsInviteModalOpen(true);
                        setUserSearch("");
                        setAvailableUsers([]);
                        setSelectedUserId("");
                        setInviteError("");
                        setInviteSuccess("");
                      }}
                    >
                      <PlusIcon />
                      Invite Member
                    </Button>
                  )}
                </section>

                {/* Quick actions */}

                <section className="rounded-xl border border-line bg-panel p-5">
                  <h2 className="mb-4 font-display text-lg font-semibold">
                    Quick Actions
                  </h2>

                  <div className="space-y-2">
                    <Link
                      to={`/projects/${project.id}/board`}
                      className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-2.5 text-sm hover:bg-secondary font-medium"
                    >
                      <BoardIcon />
                      Open Kanban Board
                    </Link>

                    <Button
                      variant="secondary"
                      className="w-full justify-start px-3 py-2.5 text-left"
                      onClick={() => openCreateTaskModal()}
                    >
                      <PlusIcon />
                      Create Task
                    </Button>

                    <Button
                      variant="secondary"
                      className="w-full justify-start px-3 py-2.5 text-left"
                      onClick={() => {
                        setIsTeamMenuOpen(false);
                        setIsManageMembersOpen(true);
                      }}
                    >
                      <UsersIcon />
                      Manage Members
                    </Button>
                  </div>
                </section>
              </aside>
            </div>
          </div>
        </main>
      </div>

      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          if (!savingProject) {
            setIsEditModalOpen(false);
            setEditError("");
          }
        }}
        title="Edit Project"
      >
        <div className="space-y-4">
          <Input
            type="text"
            placeholder="Project name"
            value={editName}
            onChange={(event) => setEditName(event.target.value)}
          />

          <div>
            <label className="mb-2 block text-sm font-medium text-neutral">
              Description
            </label>

            <textarea
              value={editDescription}
              onChange={(event) => setEditDescription(event.target.value)}
              placeholder="Describe your project..."
              rows={4}
              className="w-full resize-none rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          {editError && <p className="text-sm text-red-600">{editError}</p>}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button
              variant="outline"
              disabled={savingProject}
              onClick={() => setIsEditModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              disabled={savingProject || !editName.trim()}
              onClick={handleUpdateProject}
            >
              {savingProject ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!deletingProject) {
            setIsDeleteModalOpen(false);
            setDeleteError("");
          }
        }}
        title="Delete Project"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-700">
              Are you sure you want to delete this project?
            </p>

            <p className="mt-2 text-sm leading-6 text-red-600">
              This action cannot be undone. The project and its associated data
              may be permanently deleted.
            </p>
          </div>

          <p className="text-sm text-muted">
            Project: <strong className="text-neutral">{project.name}</strong>
          </p>

          {deleteError && <p className="text-sm text-red-600">{deleteError}</p>}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button
              variant="outline"
              disabled={deletingProject}
              onClick={() => setIsDeleteModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              disabled={deletingProject}
              onClick={handleDeleteProject}
            >
              {deletingProject ? "Deleting..." : "Delete Project"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite Member"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Search for registered users by name or email to add them to this
            project.
          </p>

          <Input
            type="text"
            placeholder="Search by name or email..."
            value={userSearch}
            onChange={(event) => {
              setUserSearch(event.target.value);
              setSelectedUserId("");
              setInviteSuccess("");
            }}
          />

          {inviteError && <p className="text-sm text-red-600">{inviteError}</p>}

          {searchLoading && (
            <p className="text-sm text-muted">Searching users...</p>
          )}

          {!searchLoading &&
            userSearch.trim().length >= 2 &&
            availableUsers.length === 0 &&
            !inviteError && (
              <p className="text-sm text-muted">No available users found.</p>
            )}

          {availableUsers.length > 0 && (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {availableUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setSelectedUserId(user.id)}
                  className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                    selectedUserId === user.id
                      ? "border-primary bg-secondary/30"
                      : "border-line hover:bg-paper"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-secondary">
                    {user.name
                      .split(" ")
                      .map((word) => word[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-neutral">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>

                  {selectedUserId === user.id && (
                    <span className="text-sm font-medium text-primary">
                      Selected
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {inviteSuccess && (
            <p className="text-sm text-green-700">{inviteSuccess}</p>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button
              variant="outline"
              onClick={() => setIsInviteModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              disabled={!selectedUserId || addingMember}
              onClick={handleAddMember}
            >
              {addingMember ? "Adding..." : "Add Member"}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isManageMembersOpen}
        onClose={() => {
          setIsManageMembersOpen(false);
          setMemberSearch("");
          setMemberRoleFilter("ALL");
        }}
        title="Manage Project Members"
        description="Manage team roles and project access."
      >
        <div className="space-y-4">
          <div>
            <Input
              placeholder="Search members by name..."
              value={memberSearch}
              onChange={(event) => setMemberSearch(event.target.value)}
            />

            <select
              value={memberRoleFilter}
              onChange={(event) =>
                setMemberRoleFilter(
                  event.target.value as "ALL" | "ADMIN" | "MEMBER"
                )
              }
              className="mt-3 w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-sm text-neutral outline-none focus:border-primary"
            >
              <option value="ALL">All Roles</option>
              <option value="ADMIN">Admins</option>
              <option value="MEMBER">Members</option>
            </select>
          </div>

          {membersLoading ? (
            <p className="text-sm text-muted">Loading members...</p>
          ) : (
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {/* Project Owner */}
              <Member
                initials={project.owner_name
                  .split(" ")
                  .map((word) => word[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
                name={project.owner_name}
                role="Owner"
              />

              {/* Other Members */}
              {filteredMembers.length === 0 ? (
                <p className="text-sm text-muted">
                  {memberSearch
                    ? "No members found."
                    : "No other members have been added yet."
                  }
                </p>
              ) : (
                filteredMembers
                  .filter((member) => member.id !== project.owner_id)
                  .map((member) => (
                    <Member
                      key={member.id}
                      initials={member.name
                        .split(" ")
                        .map((word) => word[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                      name={member.name}
                      role={member.role === "ADMIN" ? "Admin" : "Member"}
                      memberRole={
                        canChangeMemberRoles ? member.role : undefined
                      }
                      onRoleChange={
                        canChangeMemberRoles
                          ? (newRole) =>
                              handleUpdateMemberRole(member.id, newRole)
                          : undefined
                      }
                      updatingRole={removingMemberId === member.id}
                      onRemove={
                        canRemoveMember(member.role)
                          ? () => handleRemoveMember(member.id)
                          : undefined
                      }
                      removing={removingMemberId === member.id}
                    />
                  ))
              )}
            </div>
          )}

          <div className="flex justify-end border-t border-line pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsManageMembersOpen(false);
                setMemberSearch("");
                setMemberRoleFilter("ALL");
              }}
            >
              Close
            </Button>
          </div>
        </div>
      </Modal>

      <CreateTaskModal
        isOpen={showCreateTaskModal}
        onClose={() => setShowCreateTaskModal(false)}
        newTask={newTask}
        setNewTask={setNewTask}
        members={members}
        membersLoading={membersLoading}
        error={createTaskError}
        creating={creatingTask}
        onSubmit={handleCreateTask}
      />
    </div>
  );
};

/* ============================================================
   COMPONENTS
   ============================================================ */

const ProjectTab = ({
  label,
  count,
  active = false,
}: {
  label: string;
  count?: number;
  active?: boolean;
}) => {
  return (
    <button
      type="button"
      className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm ${
        active
          ? "border-primary font-medium text-primary"
          : "border-transparent text-muted hover:text-neutral"
      }`}
    >
      {label}

      {count !== undefined && (
        <Badge variant="default" className="px-1.5 py-0.5 text-[10px]">
          {count}
        </Badge>
      )}
    </button>
  );
};

const DetailRow = ({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) => {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm text-muted">{label}</span>

      <span
        className={`text-right text-sm font-medium ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
};

const Member = ({
  initials,
  name,
  role,
  onRemove,
  removing = false,
  memberRole,
  onRoleChange,
  updatingRole = false,
}: {
  initials: string;
  name: string;
  role: string;
  onRemove?: () => void;
  removing?: boolean;
  memberRole?: "ADMIN" | "MEMBER";
  onRoleChange?: (role: "ADMIN" | "MEMBER") => void;
  updatingRole?: boolean;
}) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-secondary">
        {initials}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted">{role}</p>
      </div>

      {role === "Owner" && (
        <Badge variant="default" className="ml-auto px-2 py-1 text-[10px]">
          Owner
        </Badge>
      )}

      {memberRole && onRoleChange && (
        <select
          value={memberRole}
          onChange={(event) =>
            onRoleChange(event.target.value as "ADMIN" | "MEMBER")
          }
          disabled={updatingRole}
          aria-label={`Change ${name}'s role`}
          className="rounded-lg border border-line bg-panel px-2 py-1.5 text-xs text-neutral disabled:opacity-50"
        >
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </select>
      )}

      {onRemove && (
        <Button
          type="button"
          variant="secondary"
          onClick={onRemove}
          disabled={removing}
          className="shrink-0 text-xs font-medium text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {removing ? "Removing..." : "Remove"}
        </Button>
      )}
    </div>
  );
};

/* ============================================================
   ICONS
   ============================================================ */

const UserSmallIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-3.5 w-3.5"
  >
    <circle cx="12" cy="8" r="3" />
    <path d="M5.5 20c.7-3.3 3.1-5 6.5-5s5.8 1.7 6.5 5" />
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

const BoardIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M9 4v16M15 4v16" />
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

const EditIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-4 w-4"
  >
    <path d="m14 5 5 5" />
    <path d="M5 19h5l9-9-5-5-9 9v5Z" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-3.5 w-3.5"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
    <circle cx="5" cy="12" r="1.5" />
    <circle cx="12" cy="12" r="1.5" />
    <circle cx="19" cy="12" r="1.5" />
  </svg>
);

export default ProjectDetails;
