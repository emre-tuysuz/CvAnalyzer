// Auth
export interface RegisterDto {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  token: string;
  fullName: string;
  email: string;
  roles: string[];
}

export interface MeResponseDto {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  createdAt: string;
}

export interface AdminUserDto {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  roles: string[];
}

// CV
export interface CvCreateDto {
  title: string;
  rawText: string;
}

export interface CvUpdateDto {
  title: string;
  rawText: string;
}

export interface CvResponseDto {
  id: string;
  title: string;
  rawText: string;
  createdAt: string;
}

// Jobs
export interface JobCreateDto {
  title: string;
  company: string;
  rawText: string;
}

export interface JobUpdateDto {
  title: string;
  company: string;
  rawText: string;
}

export interface JobResponseDto {
  id: string;
  title: string;
  company: string;
  rawText: string;
  createdAt: string;
}

// Analysis
export interface AnalysisCreateDto {
  cvId: string;
  jobId: string;
}

export interface AnalysisResponseDto {
  id: string;
  cvId: string;
  cvTitle: string;
  jobId: string;
  jobTitle: string;
  jobCompany: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  suggestions: string[];
  explanation: string;
  createdAt: string;
}

// Audit
export interface AuditLogResponseDto {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  metaJson: string | null;
}

export interface PagedAuditResponse {
  items: AuditLogResponseDto[];
  page: number;
  pageSize: number;
  totalCount: number;
}

// API Error
export interface ApiError {
  error: string;
}
