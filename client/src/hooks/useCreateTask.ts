import { useState, type FormEvent } from "react";
import { createTask, type CreateTaskData, type TaskStatus } from "../services/task.service";

const useCreateTask = (
    projectId: string | undefined,
    onSuccess: () => Promise<void>
) => {
    const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);

    const [newTask, setNewTask] = useState<CreateTaskData>({
        title: "",
        description: "",
        priority: "MEDIUM",
        status: "TODO",
    })

    const [createTaskError, setCreateTaskError] = useState("");
    const [creatingTask, setCreatingTask] = useState(false);

    const openCreateTaskModal = (status: TaskStatus = "TODO") => {
        setNewTask({
            title: "",
            description: "",
            priority: "MEDIUM",
            status,
        })

        setCreateTaskError("");
        setShowCreateTaskModal(true);
    }

    const handleCreateTask = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!projectId) {
            setCreateTaskError("Project ID is missing.");
            return;
        }

        if (!newTask.title.trim()) {
            setCreateTaskError("Task title is required.");
            return;
        }

        try {
            setCreatingTask(true);
            setCreateTaskError("");

            await createTask(projectId, {
                ...newTask,
                title: newTask.title.trim(),
                description: newTask.description?.trim() || undefined,
            })

            await onSuccess();

            setShowCreateTaskModal(false)

            setNewTask({
                title: "",
                description: "",
                priority: "MEDIUM",
                status: "TODO",
            })
        } catch {
            setCreateTaskError("Failed to create task. Please try again.")
        } finally {
            setCreatingTask(false);
        }
    }

    return {
        showCreateTaskModal,
        setShowCreateTaskModal,
        newTask,
        setNewTask,
        createTaskError,
        creatingTask,
        openCreateTaskModal,
        handleCreateTask,
    }
}

export default useCreateTask;