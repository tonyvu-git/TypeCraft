const API_URL = ((import.meta.env.VITE_API_URL as string) || '/api').replace(/\/$/, '');

class ApiError extends Error {
  public status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('admin_token');
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = 'An error occurred';
    try {
      const errorData = await response.json();
      message = errorData.error || message;
    } catch {
      // Ignored
    }
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      window.location.href = '/login';
    }
    throw new ApiError(response.status, message);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : (null as T);
}

export const apiService = {
  async login(username: string, password: string): Promise<any> {
    return request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async getAdminUsers(): Promise<any[]> {
    return request<any[]>('/admin/users');
  },

  async createAdminUser(data: any): Promise<any> {
    return request<any>('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateAdminUser(id: string, data: any): Promise<any> {
    return request<any>(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteAdminUser(id: string): Promise<any> {
    return request<any>(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  },

  async resetPassword(id: string): Promise<any> {
    return request<any>(`/admin/users/${id}/reset-password`, {
      method: 'POST',
    });
  },

  async resetProgress(id: string): Promise<any> {
    return request<any>(`/admin/users/${id}/reset-progress`, {
      method: 'POST',
    });
  },

  async getAdminTenants(): Promise<any[]> {
    return request<any[]>('/admin/tenants');
  },

  async getAdminItems(): Promise<any[]> {
    return request<any[]>('/admin/items');
  },

  async updateAdminItemSprite(id: string, spriteCol: number, spriteRow: number): Promise<any> {
    return request<any>(`/admin/items/${id}/sprite`, {
      method: 'PUT',
      body: JSON.stringify({ spriteCol, spriteRow }),
    });
  },

  async getAdminLessons(): Promise<any[]> {
    return request<any[]>('/admin/lessons');
  },

  async updateLessonContent(id: string, contentData: string): Promise<any> {
    return request<any>(`/admin/lessons/${id}/content`, {
      method: 'PUT',
      body: JSON.stringify({ contentData }),
    });
  },
};
