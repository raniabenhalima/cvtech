import { apiRequest } from "./queryClient";
import type { 
  SearchQuery, 
  CandidateWithActions, 
  InsertCandidate,
  InsertCandidateAction,
  DashboardMetrics 
} from "@shared/schema";

export const api = {
  // Metrics
  getMetrics: async (): Promise<DashboardMetrics> => {
    const response = await apiRequest("GET", "/api/metrics");
    return response.json();
  },

  // Candidates
  getCandidates: async (): Promise<CandidateWithActions[]> => {
    const response = await apiRequest("GET", "/api/candidates");
    return response.json();
  },

  getCandidate: async (id: string): Promise<CandidateWithActions> => {
    const response = await apiRequest("GET", `/api/candidates/${id}`);
    return response.json();
  },

  createCandidate: async (candidate: InsertCandidate) => {
    const response = await apiRequest("POST", "/api/candidates", candidate);
    return response.json();
  },

  updateCandidate: async (id: string, updates: Partial<InsertCandidate>) => {
    const response = await apiRequest("PUT", `/api/candidates/${id}`, updates);
    return response.json();
  },

  deleteCandidate: async (id: string): Promise<void> => {
    await apiRequest("DELETE", `/api/candidates/${id}`);
  },

  // Search
  searchCandidates: async (query: SearchQuery): Promise<CandidateWithActions[]> => {
    const response = await apiRequest("POST", "/api/search", query);
    return response.json();
  },

  // Actions
  createCandidateAction: async (candidateId: string, action: InsertCandidateAction) => {
    const response = await apiRequest("POST", `/api/candidates/${candidateId}/actions`, action);
    return response.json();
  },

  getCandidatesByAction: async (action: string): Promise<CandidateWithActions[]> => {
    const response = await apiRequest("GET", `/api/candidates/by-action/${action}`);
    return response.json();
  },

  // File upload
  getUploadUrl: async () => {
    const response = await apiRequest("POST", "/api/objects/upload");
    return response.json();
  },

  updateCandidateCV: async (candidateId: string, cvFileURL: string) => {
    const response = await apiRequest("PUT", `/api/candidates/${candidateId}/cv-file`, {
      cvFileURL,
    });
    return response.json();
  },
};
