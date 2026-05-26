const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

// --- Types ---

export interface Todo {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface AuthResponse {
  token: string;
}

export interface ApiError {
  error: string;
}

export interface CreateTodoRequest {
  title: string;
}

export interface UpdateTodoRequest {
  title?: string;
  completed?: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
}

// --- Helpers ---

class ApiRequestError extends Error {
  constructor(
    public status: number,
    public body: ApiError
  ) {
    super(body.error ?? 'Unknown API error');
    this.name = 'ApiRequestError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let body: ApiError = { error: response.statusText };
    try {
      body = await response.json();
    } catch {
      // ignore parse error
    }
    throw new ApiRequestError(response.status, body);
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// --- Auth ---

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function login(data: LoginRequest): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// --- Todos ---

export async function getTodos(token: string): Promise<Todo[]> {
  return request<Todo[]>('/todos', { method: 'GET' }, token);
}

export async function getTodo(id: number, token: string): Promise<Todo> {
  return request<Todo>(`/todos/${id}`, { method: 'GET' }, token);
}

export async function createTodo(
  data: CreateTodoRequest,
  token: string
): Promise<Todo> {
  return request<Todo>(
    '/todos',
    { method: 'POST', body: JSON.stringify(data) },
    token
  );
}

export async function updateTodo(
  id: number,
  data: UpdateTodoRequest,
  token: string
): Promise<Todo> {
  return request<Todo>(
    `/todos/${id}`,
    { method: 'PUT', body: JSON.stringify(data) },
    token
  );
}

export async function deleteTodo(id: number, token: string): Promise<void> {
  return request<void>(`/todos/${id}`, { method: 'DELETE' }, token);
}

export { ApiRequestError };