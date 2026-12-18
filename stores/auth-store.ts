"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { apiRequest, getAuthToken, setAuthToken } from "@/lib/api";
import type { Address, User } from "@/lib/types";
import { useCartStore } from "@/stores/cart-store";
import { useOrderStore } from "@/stores/order-store";

type Result = { ok: boolean; message: string };
type PasswordRecovery = {
  email: string;
  otp?: string;
  emailSent: boolean;
  verified: boolean;
};

type RegisterInput = {
  nama: string;
  alamat: string;
  email: string;
  password: string;
};

type AuthState = {
  users: User[];
  currentUserId: string | null;
  passwordRecovery: PasswordRecovery | null;
  sessionValidated: boolean;
  ensureValidSession: () => Promise<boolean>;
  register: (payload: RegisterInput) => Promise<Result>;
  login: (email: string, password: string) => Promise<Result>;
  loginAdmin: (email: string, password: string) => Promise<Result>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<Result>;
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
      users: [DEFAULT_ADMIN],
      currentUserId: null,
      passwordRecovery: null,
      sessionValidated: false,

      ensureValidSession: async () => {
        const token = getAuthToken();
        if (!token) {
          useCartStore.getState().resetCartState();
          if (get().currentUserId !== null || !get().sessionValidated) {
            set({ currentUserId: null, sessionValidated: true });
          }
          return false;
        }

        if (get().sessionValidated && get().currentUserId) {
          const userId = get().currentUserId!;
          if (useCartStore.getState().syncedUserId !== userId) {
            void useCartStore.getState().syncCart(userId);
          }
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
              void useCartStore.getState().syncCart(mapped.id);
              return true;
            }

            if (res.status === 401 || res.status === 403 || !res.status) {
              setAuthToken(null);
              useCartStore.getState().resetCartState();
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

      register: async ({ nama, alamat, email, password }) => {
        const res = await apiRequest<{ user: BackendUser; token: string }>("/auth/register", {
          method: "POST",
          body: JSON.stringify({ nama: nama.trim(), alamat: alamat.trim(), email: email.trim().toLowerCase(), password }),
        });
        if (!res.ok || !res.data) {
          return { ok: false, message: res.message || "Pendaftaran gagal." };
        }

        const user: User = {
          id: crypto.randomUUID(),
          nama: nama.trim(),
          email: cleanEmail,
          passwordHashMock: makePasswordHash(password),
          role: "PENGGUNA",
          alamatList: [],
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
          currentUserId: mapped.id,
          sessionValidated: true,
        }));
        useCartStore.getState().resetCartState();
        void useCartStore.getState().syncCart(mapped.id);
        return { ok: true, message: res.message || "Pendaftaran berhasil." };
      },

        return { ok: true, message: "Akun berhasil dibuat." };
      },
      login: (email, password) => {
        const cleanEmail = normalizeEmail(email);
        const user = get().users.find(
          (item) =>
            item.email === cleanEmail &&
            item.passwordHashMock === makePasswordHash(password),
        );

        if (!user) {
          return { ok: false, message: "Email atau kata sandi salah." };
        }
        const mapped = mapBackendUser(res.data.user);
        if (res.data.token) setAuthToken(res.data.token);
        set((state) => ({
          users: [...state.users.filter((u) => u.id !== mapped.id), mapped],
          currentUserId: mapped.id,
          sessionValidated: true,
        }));
        useCartStore.getState().resetCartState();
        void useCartStore.getState().syncCart(mapped.id);
        return { ok: true, message: res.message || "Login berhasil." };
      },

        set({ currentUserId: user.id });
        return { ok: true, message: "Login berhasil." };
      },
      loginAdmin: (email, password) => {
        const cleanEmail = normalizeEmail(email);
        let user = get().users.find((item) => item.email === cleanEmail);

        // Fallback default admin if users array was previously initialized without it
        if (!user && cleanEmail === DEFAULT_ADMIN.email) {
          user = DEFAULT_ADMIN;
          set((state) => ({ users: [...state.users, DEFAULT_ADMIN] }));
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
          useCartStore.getState().resetCartState();
          useOrderStore.getState().clearCheckout();
          set({ currentUserId: null, sessionValidated: false });
        }
      },

      requestPasswordReset: async (email) => {
        const normalizedEmail = email.trim().toLowerCase();
        const res = await apiRequest<{ otp?: string; emailSent?: boolean }>("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: normalizedEmail }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal meminta kode verifikasi." };
        }
        // Keep the development code in memory for this recovery flow only.
        set({
          passwordRecovery: {
            email: normalizedEmail,
            otp: res.data?.otp,
            emailSent: res.data?.emailSent === true,
            verified: false,
          },
        });
        return { ok: true, message: res.message || "Permintaan kode diterima." };
      },

      verifyOtp: async (email, otp) => {
        const normalizedEmail = email.trim().toLowerCase();
        const recovery = get().passwordRecovery;
        if (recovery?.email !== normalizedEmail) {
          return { ok: false, message: "Minta kode verifikasi baru untuk melanjutkan." };
        }
        const res = await apiRequest("/auth/verify-otp", {
          method: "POST",
          body: JSON.stringify({ email: normalizedEmail, otp: otp.trim() }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Kode OTP tidak valid." };
        }
        if (get().passwordRecovery !== recovery) {
          return { ok: false, message: "Gunakan kode verifikasi dari permintaan terbaru." };
        }
        set({ passwordRecovery: { ...recovery, otp: undefined, verified: true } });
        return { ok: true, message: res.message || "Kode terverifikasi." };
      },
      resetPassword: (email, password) => {
        const cleanEmail = normalizeEmail(email);
        const token = get().forgotPasswordToken;
        if (!token || token.email !== cleanEmail || !token.verified) {
          return { ok: false, message: "Silakan verifikasi OTP terlebih dulu." };
        }
        set({ passwordRecovery: null });
        return { ok: true, message: res.message || "Password berhasil diubah." };
      },
      updateCurrentUserProfile: ({ nama, email }) => {
        const user = get().getCurrentUser();
        if (!user) {
          return { ok: false, message: "Pengguna tidak ditemukan." };
        }

        const cleanEmail = normalizeEmail(email);
        const emailExists = get().users.some(
          (item) => item.email === cleanEmail && item.id !== user.id,
        );

        if (emailExists) {
          return { ok: false, message: "Email sudah digunakan akun lain." };
        }

        set((state) => ({
          users: state.users.map((item) =>
            item.id === user.id
              ? { ...item, nama: nama.trim(), email: cleanEmail }
              : item,
          ),
        }));

        return { ok: true, message: "Profil berhasil diperbarui." };
      },
      updateCurrentUserPassword: (password) => {
        const user = get().getCurrentUser();
        if (!user) {
          return { ok: false, message: "Pengguna tidak ditemukan." };
        }

        set((state) => ({
          users: state.users.map((item) =>
            item.id === user.id
              ? { ...item, passwordHashMock: makePasswordHash(password) }
              : item,
          ),
        }));

        return { ok: true, message: "Kata sandi berhasil diperbarui." };
      },

      changeAdminPassword: async (currentPassword, newPassword) => {
        const res = await apiRequest("/profile/password", {
          method: "PATCH",
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        if (!res.ok) {
          return { ok: false, message: res.message || "Gagal mengubah password admin." };
        }
        if (user.role !== "ADMIN") {
          return { ok: false, message: "Hanya admin yang dapat mengubah password di sini." };
        }
        if (user.passwordHashMock !== makePasswordHash(currentPassword)) {
          return { ok: false, message: "Password saat ini salah." };
        }

        set((state) => ({
          users: state.users.map((item) =>
            item.id === user.id
              ? { ...item, passwordHashMock: makePasswordHash(newPassword) }
              : item,
          ),
        }));

        return { ok: true, message: "Password berhasil diperbarui." };
      },
      addAddress: (address) => {
        const user = get().getCurrentUser();
        if (!user) return { ok: false, message: "Pengguna tidak ditemukan." };
        const currentList = user.alamatList ?? [];
        if (currentList.length >= 5) {
          return { ok: false, message: "Maksimal 5 alamat tersimpan." };
        }

        const newAddress: Address = { ...address, id: crypto.randomUUID() };
        set((state) => ({
          users: state.users.map((item) =>
            item.id === user.id
              ? { ...item, alamatList: [...(item.alamatList ?? []), newAddress] }
              : item,
          ),
        }));

        return { ok: true, message: "Alamat berhasil ditambahkan." };
      },
      updateAddress: (address) => {
        const user = get().getCurrentUser();
        if (!user) return { ok: false, message: "Pengguna tidak ditemukan." };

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
              : item,
          ),
        }));

        return { ok: true, message: "Alamat berhasil diperbarui." };
      },
      removeAddress: (addressId) => {
        const user = get().getCurrentUser();
        if (!user) return { ok: false, message: "Pengguna tidak ditemukan." };

        set((state) => ({
          users: state.users.map((item) =>
            item.id === user.id
              ? {
                  ...item,
                  alamatList: (item.alamatList ?? []).filter((a) => a.id !== addressId),
                }
              : item,
          ),
        }));

        return { ok: true, message: "Alamat berhasil dihapus." };
      },
      getCurrentUser: () => {
        const state = get();
        if (!state.currentUserId) return null;
        return state.users.find((user) => user.id === state.currentUserId) ?? null;
      },
    }),
    {
      name: "lppm-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        users: state.users,
        currentUserId: state.currentUserId,
      }),
    }
  )
);
