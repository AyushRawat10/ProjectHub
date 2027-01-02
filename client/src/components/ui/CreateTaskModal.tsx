import type { Dispatch, FormEvent, SetStateAction } from "react";

import Modal from "./Modal";
import Input from "./Input";
import Button from "./Button";

import type { CreateTaskData, TaskPriority, TaskStatus } from "../../services/task.service";

type TaskAssignee = {
    id: string;
    name: string;
    email: string;
};

type CreateTaskModalProps = {
    isOpen: boolean;
    onClose: () => void;
    newTask: CreateTaskData;
    setNewTask: Dispatch<SetStateAction<CreateTaskData>>;
    members: TaskAssignee[];
    membersLoading: boolean;
    error: string;
    creating: boolean;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const CreateTaskModal = ({
    isOpen,
    onClose,
    newTask,
    setNewTask,
    members,
    membersLoading,
    error,
    creating,
    onSubmit,
}: CreateTaskModalProps) => {
    return (
        <Modal
        isOpen={isOpen}
        onClose={() => {
            if (!creating) {
                onClose();
            }
        }}
        title="Create New Task"
        description="Add a task to your project board."
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <Input
                label="Task Title"
                placeholder="Enter task title"
                value={newTask.title}
                onChange={(event) =>
                    setNewTask((current) => ({
                    ...current,
                    title: event.target.value,
                    }))
                }
                required
                />
    
                <div>
                <label className="mb-1.5 block text-sm font-medium text-neutral">
                    Description
                </label>
    
                <textarea
                    value={newTask.description ?? ""}
                    onChange={(event) =>
                        setNewTask((current) => ({
                            ...current,
                            description: event.target.value,
                        }))
                    }
                    placeholder="Describe the task..."
                    rows={3}
                    className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-neutral outline-none focus:border-primary"
                />
                </div>
    
                <div>
                    <label
                        htmlFor="assigneeId"
                        className="mb-1.5 block text-sm font-medium text-neutral"
                    >
                        Assignee
                    </label>
        
                    <select
                        id="assigneeId"
                        value={newTask.assigneeId ?? ""}
                        onChange={(event) =>
                            setNewTask((current) => ({
                                ...current,
                                assigneeId: event.target.value || undefined,
                            }))
                        }
                        disabled={membersLoading}
                        className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-neutral outline-none focus:border-primary disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <option value="">
                            {membersLoading ? "Loading members..." : "Unassigned"}
                        </option>
        
                        {members.map((member) => (
                            <option key={member.id} value={member.id}>
                                {member.name} ({member.email})
                            </option>
                        ))}
                    </select>
                </div>
    
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-neutral">
                        Priority
                    </label>
        
                    <select
                        value={newTask.priority ?? "MEDIUM"}
                        onChange={(event) =>
                            setNewTask((current) => ({
                                ...current,
                                priority: event.target.value as TaskPriority,
                            }))
                        }
                        className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-neutral outline-none focus:border-primary"
                    >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                    </select>
                </div>
    
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-neutral">
                        Status
                    </label>
        
                    <select
                        value={newTask.status ?? "TODO"}
                        onChange={(event) =>
                            setNewTask((current) => ({
                                ...current,
                                status: event.target.value as TaskStatus,
                            }))
                        }
                        className="w-full rounded-lg border border-line bg-panel px-3 py-2.5 text-sm text-neutral outline-none focus:border-primary"
                    >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="DONE">Done</option>
                    </select>
                </div>
    
                {error && (
                    <p className="text-sm text-red-600">{error}</p>
                )}
    
                <div className="flex justify-end gap-2 pt-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={creating}
                    >
                        Cancel
                    </Button>
        
                    <Button type="submit" disabled={creating}>
                        {creating ? "Creating..." : "Create Task"}
                    </Button>
                </div>
            </form>
        </Modal>
    )
}

export default CreateTaskModal;