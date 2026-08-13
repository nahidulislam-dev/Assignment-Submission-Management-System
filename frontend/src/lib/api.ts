import type {
  AssignmentDto,
  ClassSubjectDto,
  CreateAssignmentInput,
  CreateGuardianInput,
  CreateRoleInput,
  CreateSchoolClassInput,
  CreateSectionInput,
  CreateSubjectInput,
  CreateUserInput,
  CurrentUserProfile,
  EmployeeDto,
  GuardianDto,
  LoginRequest,
  LoginResponse,
  PagedResult,
  PermissionDto,
  RoleDto,
  SaveStudentInput,
  SchoolClassDto,
  SectionDto,
  StudentDto,
  SubjectDto,
  SubjectTeacherDto,
  SubmissionDto,
  TeacherDto,
  UpdateGuardianInput,
  UpdateRoleInput,
  UpdateSchoolClassInput,
  UpdateSectionInput,
  UpdateSubjectInput,
  UpdateUserInput,
  UserDto,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://localhost:7083";

/** Builds an absolute, openable URL for a relative attachment path returned by the API (e.g. "/uploads/assignments/xyz.pdf"). */
export function attachmentUrl(path?: string | null): string | null {
  if (!path) return null;
  return `${API_BASE_URL}${path}`;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: { field: string; message: string }[];

  constructor(
    message: string,
    status: number,
    fieldErrors?: { field: string; message: string }[],
  ) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("schoolerp.token");
}

async function request<T>(
  path: string,
  options: RequestInit & { form?: FormData } = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  let body = options.body;
  if (options.form) {
    body = options.form;
  } else if (body && typeof body !== "string") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  } else if (body) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    body,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const message =
      data?.message ?? data?.title ?? `Request failed (${res.status})`;
    throw new ApiError(message, res.status, data?.errors);
  }

  return data as T;
}

function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  lookups: {
    schoolClasses: () => request<SchoolClassDto[]>("/api/SchoolClasses"),
    sections: () => request<SectionDto[]>("/api/Sections"),
    subjects: () => request<SubjectDto[]>("/api/Subjects"),
  },

  auth: {
    login: (payload: LoginRequest) =>
      request<LoginResponse>("/api/Auth/login", {
        method: "POST",
        body: payload as unknown as string,
      }),
  },

  currentUser: {
    /** Profile + roles + effective permissions for the logged-in user, derived server-side from the JWT — always reflects the latest role/permission assignments, even if they changed since login. */
    profile: () => request<CurrentUserProfile>("/api/CurrentUser/profile"),
  },

  assignments: {
    list: (
      params: {
        pageNumber?: number;
        pageSize?: number;
        searchTerm?: string;
        status?: string;
      } = {},
    ) =>
      request<PagedResult<AssignmentDto>>(
        `/api/Assignments${toQueryString(params)}`,
      ),

    myAssignments: () => request<AssignmentDto[]>("/api/Assignments/my"),

    get: (id: number) => request<AssignmentDto>(`/api/Assignments/${id}`),

    create: (input: CreateAssignmentInput) => {
      const form = new FormData();
      form.set("Title", input.title);
      form.set("Description", input.description);
      form.set("Deadline", input.deadline);
      form.set("MaxMarks", String(input.maxMarks));
      form.set("AllowLateSubmission", String(input.allowLateSubmission));
      form.set("AllowResubmission", String(input.allowResubmission));
      form.set("SchoolClassId", String(input.schoolClassId));
      if (input.sectionId) form.set("SectionId", String(input.sectionId));
      form.set("SubjectId", String(input.subjectId));
      if (input.attachmentFile) form.set("AttachmentFile", input.attachmentFile);
      return request<AssignmentDto>("/api/Assignments", {
        method: "POST",
        form,
      });
    },

    publish: (id: number) =>
      request<AssignmentDto>(`/api/Assignments/${id}/publish`, {
        method: "POST",
      }),

    unpublish: (id: number) =>
      request<AssignmentDto>(`/api/Assignments/${id}/unpublish`, {
        method: "POST",
      }),

    remove: (id: number) =>
      request<void>(`/api/Assignments/${id}`, { method: "DELETE" }),
  },

  submissions: {
    list: (params: {
      assignmentId?: number;
      pageNumber?: number;
      pageSize?: number;
    }) =>
      request<PagedResult<SubmissionDto>>(
        `/api/Submissions${toQueryString(params)}`,
      ),

    mySubmissions: () => request<SubmissionDto[]>("/api/Submissions/my"),

    get: (id: number) => request<SubmissionDto>(`/api/Submissions/${id}`),

    submit: (assignmentId: number, answerText: string, attachmentFile?: File | null) => {
      const form = new FormData();
      form.set("AssignmentId", String(assignmentId));
      form.set("AnswerText", answerText);
      if (attachmentFile) form.set("AttachmentFile", attachmentFile);
      return request<SubmissionDto>("/api/Submissions", {
        method: "POST",
        form,
      });
    },

    update: (id: number, answerText: string, attachmentFile?: File | null) => {
      const form = new FormData();
      form.set("AnswerText", answerText);
      if (attachmentFile) form.set("AttachmentFile", attachmentFile);
      return request<SubmissionDto>(`/api/Submissions/${id}`, {
        method: "PUT",
        form,
      });
    },

    grade: (id: number, marksObtained: number, feedback: string) =>
      request<SubmissionDto>(`/api/Submissions/${id}/grade`, {
        method: "POST",
        body: { marksObtained, feedback } as unknown as string,
      }),

    changeStatus: (id: number, status: string) =>
      request<SubmissionDto>(`/api/Submissions/${id}/status`, {
        method: "POST",
        body: { status } as unknown as string,
      }),
  },

  // ---- Admin: users, roles, classes/sections/subjects, teacher assignment ----
  admin: {
    users: {
      list: () => request<UserDto[]>("/api/User"),
      create: (input: CreateUserInput) =>
        request<UserDto>("/api/User", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateUserInput) =>
        request<UserDto>(`/api/User/${id}`, {
          method: "PUT",
          body: { id, ...input } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/User/${id}`, { method: "DELETE" }),
      roles: (userId: number) =>
        request<RoleDto[]>(`/api/User/${userId}/roles`),
      assignRole: (userId: number, roleId: number) =>
        request<void>("/api/User/assign-role", {
          method: "POST",
          body: { userId, roleId } as unknown as string,
        }),
      removeRole: (userId: number, roleId: number) =>
        request<void>(`/api/User/${userId}/roles/${roleId}`, {
          method: "DELETE",
        }),
    },

    roles: {
      list: () => request<RoleDto[]>("/api/Role"),
      create: (input: CreateRoleInput) =>
        request<RoleDto>("/api/Role", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateRoleInput) =>
        request<RoleDto>(`/api/Role/${id}`, {
          method: "PUT",
          body: { id, ...input } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/Role/${id}`, { method: "DELETE" }),
      permissions: (roleId: number) =>
        request<PermissionDto[]>(`/api/Role/${roleId}/permissions`),
      assignPermissions: (roleId: number, permissionIds: number[]) =>
        request<void>("/api/Role/assign-permissions", {
          method: "POST",
          body: { roleId, permissionIds } as unknown as string,
        }),
      removePermission: (roleId: number, permissionId: number) =>
        request<void>(`/api/Role/${roleId}/permissions/${permissionId}`, {
          method: "DELETE",
        }),
    },

    permissions: {
      list: () => request<PermissionDto[]>("/api/Permission"),
      create: (name: string) =>
        request<PermissionDto>("/api/Permission", {
          method: "POST",
          body: { name } as unknown as string,
        }),
      update: (id: number, name: string) =>
        request<PermissionDto>(`/api/Permission/${id}`, {
          method: "PUT",
          body: { id, name } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/Permission/${id}`, { method: "DELETE" }),
    },

    classes: {
      create: (input: CreateSchoolClassInput) =>
        request<SchoolClassDto>("/api/SchoolClasses", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateSchoolClassInput) =>
        request<SchoolClassDto>(`/api/SchoolClasses/${id}`, {
          method: "PUT",
          body: { id, ...input } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/SchoolClasses/${id}`, { method: "DELETE" }),
    },

    sections: {
      create: (input: CreateSectionInput) =>
        request<SectionDto>("/api/Sections", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateSectionInput) =>
        request<SectionDto>(`/api/Sections/${id}`, {
          method: "PUT",
          body: { id, ...input } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/Sections/${id}`, { method: "DELETE" }),
    },

    subjects: {
      create: (input: CreateSubjectInput) =>
        request<SubjectDto>("/api/Subjects", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateSubjectInput) =>
        request<SubjectDto>(`/api/Subjects/${id}`, {
          method: "PUT",
          body: { id, ...input } as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/Subjects/${id}`, { method: "DELETE" }),
    },

    classSubjects: {
      list: () => request<ClassSubjectDto[]>("/api/ClassSubjects"),
      assign: (classId: number, subjectId: number, isOptional: boolean) =>
        request<ClassSubjectDto>("/api/ClassSubjects", {
          method: "POST",
          body: { classId, subjectId, isOptional } as unknown as string,
        }),
      remove: (classId: number, subjectId: number) =>
        request<void>(`/api/ClassSubjects/${classId}/${subjectId}`, {
          method: "DELETE",
        }),
    },

    employees: {
      list: () => request<EmployeeDto[]>("/api/Employees"),
    },

    teachers: {
      list: () => request<TeacherDto[]>("/api/Teachers"),
    },

    subjectTeachers: {
      list: () => request<SubjectTeacherDto[]>("/api/SubjectTeachers"),
      assign: (subjectId: number, teacherId: number) =>
        request<SubjectTeacherDto>("/api/SubjectTeachers", {
          method: "POST",
          body: { subjectId, teacherId } as unknown as string,
        }),
      remove: (subjectId: number, teacherId: number) =>
        request<void>(`/api/SubjectTeachers/${subjectId}/${teacherId}`, {
          method: "DELETE",
        }),
    },

    guardians: {
      list: () => request<GuardianDto[]>("/api/Guardians"),
      search: (keyword: string) =>
        request<GuardianDto[]>(`/api/Guardians/search${toQueryString({ keyword })}`),
      create: (input: CreateGuardianInput) =>
        request<GuardianDto>("/api/Guardians", {
          method: "POST",
          body: input as unknown as string,
        }),
      update: (id: number, input: UpdateGuardianInput) =>
        request<GuardianDto>(`/api/Guardians/${id}`, {
          method: "PUT",
          body: input as unknown as string,
        }),
      remove: (id: number) =>
        request<void>(`/api/Guardians/${id}`, { method: "DELETE" }),
    },

    students: {
      list: () => request<StudentDto[]>("/api/Students"),
      get: (id: number) => request<StudentDto>(`/api/Students/${id}`),

      create: (input: SaveStudentInput) => {
        const form = studentFormData(input);
        return request<StudentDto>("/api/Students", { method: "POST", form });
      },

      update: (id: number, input: SaveStudentInput) => {
        const form = studentFormData(input);
        form.set("Id", String(id));
        return request<StudentDto>(`/api/Students/${id}`, { method: "PUT", form });
      },

      remove: (id: number) =>
        request<void>(`/api/Students/${id}`, { method: "DELETE" }),
    },
  },
};

/** Builds the multipart/form-data body [Consumes("multipart/form-data")] expects, including the Guardians[i].GuardianId / Guardians[i].Relation array binding ASP.NET Core model binding requires. */
function studentFormData(input: SaveStudentInput): FormData {
  const form = new FormData();
  form.set("AdmissionNumber", input.admissionNumber);
  form.set("FullName", input.fullName);
  form.set("DateOfBirth", input.dateOfBirth);
  form.set("RollNo", input.rollNo);
  form.set("AdmissionDate", input.admissionDate);
  form.set("Gender", input.gender);
  if (input.bloodGroup) form.set("BloodGroup", input.bloodGroup);
  if (input.address) form.set("Address", input.address);
  form.set("ClassId", String(input.classId));
  form.set("SectionId", String(input.sectionId));
  if (input.photoFile) form.set("PhotoFile", input.photoFile);
  input.guardians.forEach((g, i) => {
    form.set(`Guardians[${i}].GuardianId`, String(g.guardianId));
    form.set(`Guardians[${i}].Relation`, g.relation);
  });
  return form;
}
