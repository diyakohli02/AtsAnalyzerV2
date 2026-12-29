export interface User {
  id: string;
  full_name: string;
  email: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Resume {
  id: string;
  filename: string;
  char_count: number;
  preview: string;
  created_at: string;
}

export interface AnalysisReport {
  id: string;
  resume_id: string;
  resume_filename: string;
  job_title: string;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  suggestions: string[];
  created_at: string;
}
