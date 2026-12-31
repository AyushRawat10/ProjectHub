import api from "./api";

export type Project = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  owner_name: string;
  owner_email: string;
  owner_avatar_url: string | null;
};

type GetProjectsResponse = {
  message: string;
  projects: Project[];
};

export type CreateProjectData = {
  name: string;
  description?: string;
}

type CreateProjectResponse = {
  message: string;
  project: Project;
}

type GetProjectResponse = {
  message: string;
  project: Project;
}

export const getProjects = async (): Promise<Project[]> => {
  const response = await api.get<GetProjectsResponse>("/projects");

  return response.data.projects;
};

export const createProject = async (
  data: CreateProjectData
): Promise<Project> => {
  const response = await api.post<CreateProjectResponse>("/projects", data);

  return response.data.project;
}

export const getProjectById = async (
  projectId: string
): Promise<Project> => {
  const response = await api.get<GetProjectResponse>(`/projects/${projectId}`);

  return response.data.project;
}

type UpdateProjectResponse = {
  message: string;
  project: Project;
};

type DeleteProjectResponse = {
  message: string;
};

export type UpdateProjectData = {
  name?: string;
  description?: string;
};

export const updateProject = async (
  projectId: string,
  data: UpdateProjectData
): Promise<Project> => {
  const response = await api.patch<UpdateProjectResponse>(
    `/projects/${projectId}`,
    data
  );

  return response.data.project;
};

export const deleteProject = async (
  projectId: string
): Promise<string> => {
  const response = await api.delete<DeleteProjectResponse>(
    `/projects/${projectId}`
  )

  return response.data.message
}