import axios from "axios";
import type { AnalysisReport, AuthResponse, Resume, User } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("ats_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  signup: async (full_name: string, email: string, password: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>("/api/auth/signup", {
      full_name,
      email,
      password,
    });
    return data;
  },
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>("/api/auth/login", { email, password });
    return data;
  },
  me: async (): Promise<User> => {
    const { data } = await apiClient.get<User>("/api/auth/me");
    return data;
  },
};

export const resumeApi = {
  upload: async (file: File): Promise<Resume> => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post<Resume>("/api/resumes/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
  list: async (): Promise<Resume[]> => {
    const { data } = await apiClient.get<Resume[]>("/api/resumes");
    return data;
  },
  remove: async (resumeId: string): Promise<void> => {
    await apiClient.delete(`/api/resumes/${resumeId}`);
  },
};

export const analysisApi = {
  match: async (
    resume_id: string,
    job_title: string,
    job_description: string
  ): Promise<AnalysisReport> => {
    const { data } = await apiClient.post<AnalysisReport>("/api/analysis/match", {
      resume_id,
      job_title,
      job_description,
    });
    return data;
  },
  history: async (): Promise<AnalysisReport[]> => {
    const { data } = await apiClient.get<AnalysisReport[]>("/api/analysis/history");
    return data;
  },
  remove: async (analysisId: string): Promise<void> => {
    await apiClient.delete(`/api/analysis/${analysisId}`);
  },
};
