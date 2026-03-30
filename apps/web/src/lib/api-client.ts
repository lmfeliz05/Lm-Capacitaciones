import { getAccessToken } from "./auth-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

type LoginInput = {
  email: string;
  password: string;
};

type RegisterInput = {
  fullName: string;
  email: string;
  password: string;
  role: "instructor" | "alumno";
};

export type UserRole = "admin" | "instructor" | "alumno";

type AuthApiResponse = {
  user: {
    sub: string;
    email: string;
    fullName: string;
    roles: string[];
  };
  accessToken: string;
};

export type EnrollmentItem = {
  enrollmentId: string;
  courseId: string;
  enrolledAt: string;
  course: {
    id: string;
    title: string;
    slug: string;
    subtitle: string;
    coverImageUrl: string | null;
    level: string;
    isPublished: boolean;
    instructorName: string;
  };
  progress: {
    totalLessons: number;
    completedLessons: number;
    progressPercent: number;
    isCompleted: boolean;
    lastLessonId: string | null;
    lastLessonTitle: string | null;
    lastPositionSeconds: number;
    updatedAt: string | null;
  };
};

export type CourseProgressResponse = {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  isCompleted: boolean;
  lastLessonId: string | null;
  lastLessonTitle: string | null;
  lastSectionId: string | null;
  lastPositionSeconds: number;
  updatedAt: string | null;
  isEnrolled?: boolean;
  lessons: Array<{
    lessonId: string;
    title: string;
    sectionId: string;
    sectionTitle: string;
    sectionPosition: number;
    lessonPosition: number;
    durationSeconds: number;
    isPreview: boolean;
    completed: boolean;
    completedAt: string | null;
    lastPositionSeconds: number;
    updatedAt: string | null;
  }>;
};

export type AdminUserItem = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  roles: UserRole[];
  createdAt: string;
  updatedAt: string;
};

export type AdminCategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ModerationCourseItem = {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  slug: string;
  description: string;
  subtitle: string;
  category: string;
  level: string;
  priceCents: number;
  currency: string;
  isPublished: boolean;
  workflowStatus: "draft" | "ready_for_review" | "published" | "archived";
  reviewFeedback: string | null;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ManageCourseItem = {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  slug: string;
  description: string;
  subtitle: string;
  coverImageUrl: string | null;
  promoVideoUrl: string | null;
  category: string;
  level: string;
  priceCents: number;
  currency: string;
  isPublished: boolean;
  workflowStatus: "draft" | "ready_for_review" | "published" | "archived";
  reviewFeedback: string | null;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaymentOrderItem = {
  id: string;
  courseId: string;
  studentId: string;
  amountCents: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "cancelled";
  provider: string;
  providerReference: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  course: {
    id: string;
    title: string;
    slug: string;
  };
  paymentStatus: "pending" | "paid" | "failed" | "cancelled" | null;
  paymentProviderId: string | null;
};

export type SalesReportRow = {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  ordersPaid: number;
  studentsPaid: number;
  grossRevenueCents: number;
  firstSaleAt: string | null;
  lastSaleAt: string | null;
};

export type SalesByCourseReportResponse = {
  filters: {
    courseId: string | null;
    from: string | null;
    to: string | null;
  };
  summary: {
    courses: number;
    ordersPaid: number;
    studentsPaid: number;
    grossRevenueCents: number;
  };
  rows: SalesReportRow[];
};

export type StudentProgressReportRow = {
  enrollmentId: string;
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  enrolledAt: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  isCompleted: boolean;
  lastActivityAt: string | null;
};

export type StudentProgressReportResponse = {
  filters: {
    courseId: string | null;
    search: string | null;
  };
  summary: {
    enrollments: number;
    completedEnrollments: number;
    averageProgressPercent: number;
  };
  rows: StudentProgressReportRow[];
};

type UpsertLessonProgressInput = {
  completed?: boolean;
  lastPositionSeconds?: number;
};

type EnrollResponse = {
  enrollmentId: string;
  courseId: string;
  studentId: string;
  enrolledAt: string;
  alreadyEnrolled: boolean;
};

type CourseAccessResponse = {
  id: string;
  instructorId: string;
  instructorName: string;
  title: string;
  slug: string;
  description: string;
  subtitle: string;
  coverImageUrl: string | null;
  promoVideoUrl: string | null;
  category: string;
  level: string;
  priceCents: number;
  currency: string;
  isPublished: boolean;
  workflowStatus: string;
  createdAt: string;
  updatedAt: string;
  isEnrolled: boolean;
  canAccessAll: boolean;
  sections: Array<{
    id: string;
    courseId: string;
    title: string;
    position: number;
    createdAt: string;
    updatedAt: string;
    lessons: Array<{
      id: string;
      sectionId: string;
      title: string;
      description: string;
      position: number;
      durationSeconds: number;
      isPreview: boolean;
      createdAt: string;
      updatedAt: string;
      video: {
        id: string;
        lessonId: string;
        storageProvider: string;
        playbackUrl: string;
        sourceFilename: string;
        status: string;
        durationSeconds: number;
        createdAt: string;
        updatedAt: string;
      } | null;
      resources: Array<{
        id: string;
        lessonId: string;
        title: string;
        fileUrl: string;
        fileType: string;
        fileSizeBytes: number | null;
        createdAt: string;
      }>;
    }>;
  }>;
  progress: CourseProgressResponse | null;
};

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const data = text ? (JSON.parse(text) as T | { message?: string }) : null;

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data && data.message
        ? String(data.message)
        : "No se pudo completar la solicitud.";
    throw new Error(message);
  }

  return data as T;
}

export async function loginRequest(input: LoginInput): Promise<AuthApiResponse> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return parseResponse<AuthApiResponse>(response);
}

export async function registerRequest(input: RegisterInput): Promise<AuthApiResponse> {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  return parseResponse<AuthApiResponse>(response);
}

export async function meRequest() {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/auth/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<AuthApiResponse["user"]>(response);
}

export async function fetchMyEnrollmentsRequest() {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/me/enrollments`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<EnrollmentItem[]>(response);
}

export async function enrollInCourseRequest(courseId: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/${courseId}/enroll`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<EnrollResponse>(response);
}

export async function fetchCourseAccessRequest(courseId: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/${courseId}/access`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<CourseAccessResponse>(response);
}

export async function fetchMyCourseProgressRequest(courseId: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/me/enrollments/${courseId}/progress`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<CourseProgressResponse>(response);
}

export async function updateLessonProgressRequest(
  courseId: string,
  sectionId: string,
  lessonId: string,
  payload: UpsertLessonProgressInput,
) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(
    `${API_URL}/courses/${courseId}/sections/${sectionId}/lessons/${lessonId}/progress`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
  );

  return parseResponse<{
    lessonProgress: {
      lessonId: string;
      studentId: string;
      completed: boolean;
      completedAt: string | null;
      lastPositionSeconds: number;
      updatedAt: string;
    };
    courseProgress: CourseProgressResponse;
  }>(response);
}

export async function downloadCourseCertificateRequest(courseId: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/me/enrollments/${courseId}/certificate`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "No se pudo descargar el certificado.";
    try {
      const parsed = JSON.parse(text) as { message?: string };
      if (parsed.message) {
        message = parsed.message;
      }
    } catch {
      if (text.trim()) {
        message = text;
      }
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const fileName = extractFileName(response) ?? `certificado-${courseId}.pdf`;

  return { blob, fileName };
}

export async function fetchAdminUsersRequest(filters?: {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.role) {
    params.set("role", filters.role);
  }
  if (filters?.isActive !== undefined) {
    params.set("isActive", String(filters.isActive));
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/users/admin${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<AdminUserItem[]>(response);
}

export async function updateAdminUserStatusRequest(userId: string, isActive: boolean) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/users/admin/${userId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isActive }),
  });

  return parseResponse<AdminUserItem>(response);
}

export async function updateAdminUserRolesRequest(userId: string, roles: UserRole[]) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/users/admin/${userId}/roles`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ roles }),
  });

  return parseResponse<AdminUserItem>(response);
}

export async function fetchAdminCategoriesRequest(filters?: {
  search?: string;
  isActive?: boolean;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.isActive !== undefined) {
    params.set("isActive", String(filters.isActive));
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/categories/admin${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<AdminCategoryItem[]>(response);
}

export async function createAdminCategoryRequest(payload: {
  name: string;
  slug?: string;
  description?: string;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/categories/admin`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return parseResponse<AdminCategoryItem>(response);
}

export async function updateAdminCategoryRequest(
  categoryId: string,
  payload: {
    name?: string;
    slug?: string;
    description?: string;
  },
) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/categories/admin/${categoryId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return parseResponse<AdminCategoryItem>(response);
}

export async function updateAdminCategoryStatusRequest(categoryId: string, isActive: boolean) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/categories/admin/${categoryId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isActive }),
  });

  return parseResponse<AdminCategoryItem>(response);
}

export async function fetchModerationCoursesRequest(filters?: {
  search?: string;
  status?: "draft" | "ready_for_review" | "published" | "archived";
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const params = new URLSearchParams();
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  if (filters?.status) {
    params.set("status", filters.status);
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/courses/admin/moderation${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<ModerationCourseItem[]>(response);
}

export async function fetchManageCoursesRequest(includeUnpublished = true) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesión activa.");
  }

  const query = includeUnpublished ? "?includeUnpublished=true" : "";
  const response = await fetch(`${API_URL}/courses/manage${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<ManageCourseItem[]>(response);
}

export async function submitCourseForReviewRequest(courseId: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/${courseId}/submit-review`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<ModerationCourseItem>(response);
}

export async function moderateCourseRequest(
  courseId: string,
  payload: {
    action: "approve" | "request_changes" | "archive";
    feedback?: string;
  },
) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/courses/admin/${courseId}/moderate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return parseResponse<ModerationCourseItem>(response);
}

export async function createCheckoutRequest(payload: {
  courseId: string;
  provider?: string;
  autoConfirm?: boolean;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/payments/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  return parseResponse<{
    alreadyPurchased: boolean;
    checkoutUrl: string | null;
    order?: {
      id: string;
      status: "pending" | "paid" | "failed" | "cancelled";
    };
    payment?: {
      id: string;
      status: "pending" | "paid" | "failed" | "cancelled";
    };
    course: {
      id: string;
      title: string;
      slug: string;
      amountCents: number;
      currency: string;
    };
  }>(response);
}

export async function confirmOrderRequest(orderId: string, providerPaymentId?: string) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const response = await fetch(`${API_URL}/payments/orders/${orderId}/confirm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ providerPaymentId }),
  });

  return parseResponse<{
    order: PaymentOrderItem;
    payment: {
      id: string;
      status: "pending" | "paid" | "failed" | "cancelled";
    };
  }>(response);
}

export async function fetchMyOrdersRequest(status?: "pending" | "paid" | "failed" | "cancelled") {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const query = status ? `?status=${status}` : "";
  const response = await fetch(`${API_URL}/payments/me/orders${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<PaymentOrderItem[]>(response);
}

export async function fetchSalesByCourseReportRequest(filters?: {
  courseId?: string;
  from?: string;
  to?: string;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const params = new URLSearchParams();
  if (filters?.courseId?.trim()) {
    params.set("courseId", filters.courseId.trim());
  }
  if (filters?.from?.trim()) {
    params.set("from", filters.from.trim());
  }
  if (filters?.to?.trim()) {
    params.set("to", filters.to.trim());
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/reports/admin/sales-by-course${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<SalesByCourseReportResponse>(response);
}

export async function fetchStudentProgressReportRequest(filters?: {
  courseId?: string;
  search?: string;
}) {
  const token = getAccessToken();
  if (!token) {
    throw new Error("No existe sesion activa.");
  }

  const params = new URLSearchParams();
  if (filters?.courseId?.trim()) {
    params.set("courseId", filters.courseId.trim());
  }
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/reports/admin/student-progress${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return parseResponse<StudentProgressReportResponse>(response);
}

function extractFileName(response: Response) {
  const contentDisposition = response.headers.get("content-disposition");
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1].replace(/"/g, ""));
  }

  const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return plainMatch?.[1] ?? null;
}
