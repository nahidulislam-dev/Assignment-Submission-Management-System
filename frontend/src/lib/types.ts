// Mirrors the backend DTOs in SchoolERP.Application/Features/{Assignment,Submission,Authentication}.

export type AssignmentStatus = "Draft" | "Published";

export type SubmissionStatus =
  | "Submitted"
  | "Late"
  | "UnderReview"
  | "ReturnedForRevision"
  | "Graded";

export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface LoginResponse {
  userId: number;
  username: string;
  email: string;
  roles: string[];
  token: string;
  expiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface CurrentUserProfile {
  userId: number;
  username: string;
  email: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
}

export interface AssignmentDto {
  id: number;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  status: AssignmentStatus;
  allowLateSubmission: boolean;
  allowResubmission: boolean;
  attachmentPath?: string | null;
  schoolClassId: number;
  schoolClassName: string;
  sectionId?: number | null;
  sectionName?: string | null;
  subjectId: number;
  subjectName: string;
  teacherId: number;
  teacherName: string;
  submissionCount: number;
  isPastDeadline: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

export interface CreateAssignmentInput {
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  allowLateSubmission: boolean;
  allowResubmission: boolean;
  schoolClassId: number;
  sectionId?: number | null;
  subjectId: number;
  attachmentFile?: File | null;
}

export interface SubmissionDto {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  assignmentDeadline: string;
  assignmentMaxMarks: number;
  studentId: number;
  studentName: string;
  studentRollNo: string;
  answerText?: string | null;
  attachmentPath?: string | null;
  submittedAt: string;
  status: SubmissionStatus;
  marksObtained?: number | null;
  feedback?: string | null;
  gradedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export type Role = "Admin" | "Teacher" | "Student" | "Accountant";

export interface SchoolClassDto {
  id: number;
  name: string;
  displayOrder: number;
}

export interface SectionDto {
  id: number;
  name: string;
  classId: number;
}

export interface SubjectDto {
  id: number;
  name: string;
  code: string;
  fullMarks: number;
  passMarks: number;
}

// ---- Admin: users, roles, classes/sections/subjects, teacher assignment ----

export interface UserDto {
  id: number;
  username: string;
  email: string;
  isActive: boolean;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  isActive: boolean;
}

export interface UpdateUserInput {
  username: string;
  email: string;
  isActive: boolean;
  /** Empty string means "keep existing password". */
  password: string;
}

export interface RoleDto {
  id: number;
  name: string;
  description?: string | null;
}

export interface CreateRoleInput {
  name: string;
  description?: string | null;
}

export interface UpdateRoleInput {
  name: string;
  description?: string | null;
}

export interface PermissionDto {
  id: number;
  name: string;
}

export interface EmployeeDto {
  id: number;
  employeeCode: string;
  fullName: string;
  phone: string;
  email?: string | null;
  isActive: boolean;
  userId?: number | null;
}

export interface TeacherDto {
  id: number;
  employeeId: number;
  qualification?: string | null;
  specialization?: string | null;
}

export interface SubjectTeacherDto {
  subjectId: number;
  teacherId: number;
}

export interface CreateSchoolClassInput {
  name: string;
  displayOrder: number;
}

export interface UpdateSchoolClassInput {
  name: string;
  displayOrder: number;
}

export interface CreateSectionInput {
  name: string;
  classId: number;
}

export interface UpdateSectionInput {
  name: string;
  classId: number;
}

export interface CreateSubjectInput {
  name: string;
  code: string;
  fullMarks: number;
  passMarks: number;
}

export interface UpdateSubjectInput {
  name: string;
  code: string;
  fullMarks: number;
  passMarks: number;
}

// ---- Admin: class ↔ subject curriculum mapping ----

export interface ClassSubjectDto {
  classId: number;
  subjectId: number;
  isOptional: boolean;
}

// ---- Admin: students & guardians ----

export interface StudentGuardianDto {
  guardianId: number;
  guardianName: string;
  phoneNumber: string;
  relation: string;
}

export interface StudentDto {
  id: number;
  admissionNumber: string;
  fullName: string;
  dateOfBirth: string;
  rollNo: string;
  admissionDate: string;
  gender: string;
  bloodGroup?: string | null;
  address?: string | null;
  photo?: string | null;
  classId: number;
  sectionId: number;
  guardians: StudentGuardianDto[];
}

export interface StudentGuardianInput {
  guardianId: number;
  relation: string;
}

export interface SaveStudentInput {
  admissionNumber: string;
  fullName: string;
  dateOfBirth: string;
  rollNo: string;
  admissionDate: string;
  gender: string;
  bloodGroup?: string;
  address?: string;
  classId: number;
  sectionId: number;
  photoFile?: File | null;
  guardians: StudentGuardianInput[];
}

export interface GuardianDto {
  id: number;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  address?: string | null;
  occupation?: string | null;
}

export interface CreateGuardianInput {
  fullName: string;
  phoneNumber: string;
  email?: string;
  address?: string;
  occupation?: string;
}

export interface UpdateGuardianInput extends CreateGuardianInput {
  id: number;
}
