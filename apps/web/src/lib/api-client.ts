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
  role: "admin" | "instructor" | "alumno";
};

type AuthApiResponse = {
  user: {
    sub: string;
    email: string;
    fullName: string;
    roles: string[];
  };
  accessToken: string;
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
