import { getProjects } from "./project.service";
import { getProjectTasks } from "./task.service";

import type { Project } from "./project.service";
import type { Task } from "./task.service";

export type DashboardData = {
    projects: Project[];
    tasks: Task[];
};

export const getDashboardData = async (): Promise<DashboardData> => {
    const projects = await getProjects();

    const taskResults = await Promise.all(
        projects.map((project) => getProjectTasks(project.id))
    );

    const tasks = taskResults.flat();

    return {
        projects,
        tasks,
    };
};