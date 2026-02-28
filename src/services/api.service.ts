import { apiClient } from "../utils/api";
import type {
  ApiResponse,
  User,
  AuthResponse,
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth";
import type {
  Compra,
  TipoCompra,
  Roommate,
  CreateCompraInput,
  CreateCompraBatchInput,
} from "../types/compras";

export const authApi = {
  signUp: (c: RegisterCredentials) =>
    apiClient.post<AuthResponse>("/auth/local/sign-up", c, false),
  signIn: (c: LoginCredentials) =>
    apiClient.post<AuthResponse>("/auth/local/sign-in", { identifier: c.identifier, password: c.password }, false),
  getMe: () => apiClient.get<{ user: User }>("/auth/me"),
  signOut: () => apiClient.post<null>("/auth/sign-out", {}),
  changePassword: (oldPassword: string, newPassword: string) =>
    apiClient.post<null>("/auth/change-password", { oldPassword, newPassword }),
  forgotPassword: (email: string) =>
    apiClient.post<null>("/auth/forgot-password", { email }, false),
  resetPassword: (userId: string, token: string, newPassword: string) =>
    apiClient.post<null>("/auth/reset-password", { userId, token, newPassword }, false),
};

export const comprasApi = {
  getAll: (page = 1, limit = 50) =>
    apiClient.get<Compra[]>(
      `/compras?page=${page}&limit=${limit}&sort=createdAt&order=desc`
    ),
  getTipos: () => apiClient.get<TipoCompra[]>("/compras/tipos"),
  getUsuarios: () => apiClient.get<Roommate[]>("/compras/usuarios"),
  create: (data: CreateCompraInput) =>
    apiClient.post<Compra>("/compras", data),
  createBatch: (data: CreateCompraBatchInput) =>
    apiClient.post<Compra[]>("/compras/batch", data),
  update: (id: string, data: { descripcion?: string; montoTotal?: number; montoDeudor?: number; tipo?: string }) =>
    apiClient.patch<Compra>(`/compras/${id}`, data),
  accept: (id: string) => apiClient.patch<Compra>(`/compras/${id}/accept`, {}),
  reject: (id: string) => apiClient.patch<Compra>(`/compras/${id}/reject`, {}),
  requestPayment: (id: string) => apiClient.patch<Compra>(`/compras/${id}/request-payment`, {}),
  confirmPayment: (id: string) => apiClient.patch<Compra>(`/compras/${id}/confirm-payment`, {}),
  rejectPayment: (id: string) => apiClient.patch<Compra>(`/compras/${id}/reject-payment`, {}),
};

export interface TransferInfoResponse {
  cbu: string;
  monto: number;
  descripcion: string;
  acreedorUsername: string;
}

export const paymentsApi = {
  getTransferInfo: (data: { acreedorId: string; compraIds?: string[] }) =>
    apiClient.post<TransferInfoResponse>("/payments/transfer-info", data),
};

export interface Friend {
  id: string;
  username: string;
  avatarUrl?: string;
  email?: string;
}

export interface FriendRequest {
  id: string;
  user: { _id: string; username: string; avatarUrl?: string };
  createdAt: string;
}

export interface FriendsRequestsData {
  sent: FriendRequest[];
  received: FriendRequest[];
}

export interface SearchUser {
  id: string;
  username: string;
  avatarUrl?: string;
  email?: string;
}

export type FriendStatus = "self" | "friend" | "pending_sent" | "pending_received" | "none";

export interface PublicUser {
  _id: string;
  username: string;
  avatarUrl?: string;
  cbu?: string;
  email?: string;
}

export const friendsApi = {
  getFriends: () => apiClient.get<Friend[]>("/friends"),
  getRequests: () => apiClient.get<FriendsRequestsData>("/friends/requests"),
  searchUsers: (q: string, limit = 20) =>
    apiClient.get<SearchUser[]>(`/friends/search?q=${encodeURIComponent(q)}&limit=${limit}`),
  sendRequest: (userId: string) =>
    apiClient.post<{ message: string }>("/friends/request", { userId }),
  acceptRequest: (requestId: string) =>
    apiClient.patch<{ message: string }>(`/friends/requests/${requestId}/accept`, {}),
  rejectRequest: (requestId: string) =>
    apiClient.patch<{ message: string }>(`/friends/requests/${requestId}/reject`, {}),
  getStatus: (userId: string) =>
    apiClient.get<{ status: FriendStatus; requestId?: string }>(`/friends/status/${userId}`),
};

export const authExtApi = {
  getUserPublic: (userId: string) =>
    apiClient.get<{ user: PublicUser }>(`/auth/profile/${userId}`),
  updateProfile: (data: { cbu?: string; username?: string; showCbu?: boolean }) =>
    apiClient.patch<{ user: { _id: string; username: string; cbu?: string; showCbu?: boolean } }>("/auth/profile", data),
};
