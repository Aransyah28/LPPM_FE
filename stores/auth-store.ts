"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { apiRequest, getAuthToken, setAuthToken } from "@/lib/api";
import type { Address, ForgotPasswordToken, User } from "@/lib/types";

type Result = { ok: boolean; message: string };
type ResetResult = Result & { otp?: string; expiresAt?: string };

type RegisterInput = {
  nama: string;
  email: string;
  password: string;
};

type BackendUser = {
  id: string;
  nama: string;
  email: string;
  role: string;
  alamatList?: Address[];
  createdAt?: string;
};

function mapBackendUser(u: BackendUser): User {
  return {
    id: u.id,
    nama: u.nama,
    email: u.email,
    passwordHashMock: "",
    role: u.role?.toUpperCase() === "ADMIN" ? "ADMIN" : "PENGGUNA",
    alamatList: u.alamatList ?? [],
    createdAt: u.createdAt || new Date().toISOString(),
  };
}

type AuthState = {
  users: User[];
  currentUserId: string | null;
  forgotPasswordToken: ForgotPasswordToken | null;
  sessionValidated: boolean;
  ensureValidSession: () => Promise<boolean>;
  register: (payload: RegisterInput) => Promise<Result>;
  login: (email: string, password: string) => Promise<Result>;
  loginAdmin: (email: string, password: string) => Promise<Result>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<ResetResult>;
  verifyOtp: (email: string, otp: string) => Promise<Result>;
  resetPassword: (email: string, password: string) => Promise<Result>;
  updateCurrentUserProfile: (payload: { nama: string; email: string }) => Promise<Result>;
  updateCurrentUserPassword: (password: string, currentPassword?: string) => Promise<Result>;
  changeAdminPassword: (currentPassword: string, newPassword: string) => Promise<Result>;
  addAddress: (address: Omit<Address, "id">) => Promise<Result>;
  updateAddress: (address: Address) => Promise<Result>;
  removeAddress: (addressId: string) => Promise<Result>;
  getCurrentUser: () => User | null;
};

let pendingSessionCheck: Promise<boolean> | null = null;

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: [],
      currentUserId: null,
      forgotPasswordToken: null,
      sessionValidated: false,

      ensureValidSession: async () => {
        const token = getAuthToken();
        if (!token) {
          if (get().currentUserId !== null || !get().sessionValidated) {
            set({ currentUserId: null, sessionValidated: true });
          }
          return false;
        }

        if (get().sessionValidated && get().currentUserId) {
          return true;
        }

        if (pendingSessionCheck) {
          return pendingSessionCheck;
        }

        pendingSessionCheck = (async () => {
          try {
            const res = await apiRequest<BackendUser>("/auth/me");
            if (res.ok && res.data) {
              const mapped = mapBackendUser(res.data);
              set((state) => ({
                users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
                currentUserId: mapped.id,
                sessionValidated: true,
              }));
              return true;
            }

            if (res.status === 401 || res.status === 403 || !res.status) {
              setAuthToken(null);
              set({ currentUserId: null, sessionValidated: true });
              return false;
            }

            set({ sessionValidated: true });
            return Boolean(get().currentUserId);
          } finally {
            pendingSessionCheck = null;
          }
        })();

        return pendingSessionCheck;
      },

      register: async ({ nama, email, password }) => {
        const res = await apiRequest<{ user: BackendUser; token: string }>("/auth/register", {
          method: "POST",
          body: JSON.stringify({ nama: nama.trim(), email: email.trim().toLowerCase(), password }),
        });
        if (!res.ok || !res.data) {
          return { ok: false, message: res.message || "Pendaftaran gagal." };
        }
        const mapped = mapBackendUser(res.data.user);
        if (res.data.token) setAuthToken(res.data.token);
        set((state) => ({
          users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
          currentUserId: mapped.id,
          sessionValidated: true,
        }));
        return { ok: true, message: res.message || "Pendaftaran berhasil." };
      },

      login: async (email, password) => {
        const res = await apiRequest<{ user: BackendUser; token: string }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        if (!res.ok || !res.data) {
          return { ok: false, message: res.message || "Email atau password salah." };
        }
        const mapped = mapBackendUser(res.data.user);
        if (res.data.token) setAuthToken(res.data.token);
        set((state) => ({
          users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
          currentUserId: mapped.id,
          sessionValidated: true,
        }));
        return { ok: true, message: res.message || "Login berhasil." };
      },

      loginAdmin: async (email, password) => {
        const res = await apiRequest<{ user: BackendUser; token: string }>("/auth/admin/login", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        if (!res.ok || !res.data) {
          return { ok: false, message: res.message || "Email atau password admin salah." };
        }
        const mapped = mapBackendUser(res.data.user);
        if (res.data.token) setAuthToken(res.data.token);
        set((state) => ({
          users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
          currentUserId: mapped.id,
          sessionValidated: true,
        }));
        return { ok: true, message: res.message || "Login admin berhasil." };
      },

      logout: async () => {
        try {
          await apiRequest("/auth/logout", { method: "POST" });
        } finally {
          setAuthToken(null);
          set({ currentUserId: null, sessionValidated: false });
        }
      },

      requestPasswordReset: async (email) => {
        const res = await apiRequest<{ otp?: string; expiresAt?: string }>("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal mengirim OTP." };
        }
        return {
          ok: true,
          message: res.message || "Kode OTP berhasil dikirim.",
          otp: res.data?.otp,
          expiresAt: res.data?.expiresAt,
        };
      },

      verifyOtp: async (email, otp) => {
        const res = await apiRequest("/auth/verify-otp", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase(), otp: otp.trim() }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Kode OTP tidak valid." };
        }
        return { ok: true, message: res.message || "OTP terverifikasi." };
      },

      resetPassword: async (email, password) => {
        const res = await apiRequest("/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal mereset password." };
        }
        set({ forgotPasswordToken: null });
        return { ok: true, message: res.message || "Password berhasil diubah." };
      },

      updateCurrentUserProfile: async ({ nama, email }) => {
        const res = await apiRequest<BackendUser>("/profile", {
          method: "PATCH",
          body: JSON.stringify({ nama: nama.trim(), email: email.trim().toLowerCase() }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal memperbarui profil." };
        }
        const currentId = get().currentUserId;
        if (currentId) {
          set((state) => ({
            users: state.users.map((u) =>
              u.id === currentId
                ? { ...u, nama: nama.trim(), email: email.trim().toLowerCase() }
                : u
            ),
          }));
        }
        return { ok: true, message: res.message || "Profil berhasil diperbarui." };
      },

      updateCurrentUserPassword: async (password, currentPassword) => {
        const res = await apiRequest("/profile/password", {
          method: "PATCH",
          body: JSON.stringify({ password, ...(currentPassword ? { currentPassword } : {}) }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal memperbarui password." };
        }
        return { ok: true, message: res.message || "Password berhasil diperbarui." };
      },

      changeAdminPassword: async (currentPassword, newPassword) => {
        const res = await apiRequest("/profile/password", {
          method: "PATCH",
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal mengubah password admin." };
        }
        return { ok: true, message: res.message || "Password admin berhasil diubah." };
      },

      addAddress: async (address) => {
        const res = await apiRequest<Address>("/addresses", {
          method: "POST",
          body: JSON.stringify(address),
        });
        if (!res.ok || !res.data) {
          return { ok: false, message: res.message || "Gagal menambahkan alamat." };
        }
        const currentId = get().currentUserId;
        if (currentId) {
          set((state) => ({
            users: state.users.map((u) =>
              u.id === currentId
                ? { ...u, alamatList: [...u.alamatList, res.data!] }
                : u
            ),
          }));
        }
        return { ok: true, message: "Alamat berhasil ditambahkan." };
      },

      updateAddress: async (address) => {
        const res = await apiRequest<Address>(`/addresses/${address.id}`, {
          method: "PATCH",
          body: JSON.stringify(address),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal memperbarui alamat." };
        }
        const currentId = get().currentUserId;
        if (currentId) {
          set((state) => ({
            users: state.users.map((u) =>
              u.id === currentId
                ? {
                  ...u,
                  alamatList: u.alamatList.map((a) =>
                    a.id === address.id ? { ...a, ...address } : a
                  ),
                }
                : u
            ),
          }));
        }
        return { ok: true, message: "Alamat berhasil diperbarui." };
      },

      removeAddress: async (addressId) => {
        const res = await apiRequest(`/addresses/${addressId}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal menghapus alamat." };
        }
        const currentId = get().currentUserId;
        if (currentId) {
          set((state) => ({
            users: state.users.map((u) =>
              u.id === currentId
                ? { ...u, alamatList: u.alamatList.filter((a) => a.id !== addressId) }
                : u
            ),
          }));
        }
        return { ok: true, message: "Alamat berhasil dihapus." };
      },

      getCurrentUser: () => {
        const state = get();
        if (!state.currentUserId) return null;
        return state.users.find((u) => u.id === state.currentUserId) ?? null;
      },
    }),
    {
      name: "lppm-auth-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        users: state.users,
        currentUserId: state.currentUserId,
        forgotPasswordToken: state.forgotPasswordToken,
      }),
    }
  )
);
