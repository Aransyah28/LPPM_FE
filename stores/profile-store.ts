"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Address } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";

type ProfilePayload = {
  nama: string;
  email: string;
  passwordSaatIni?: string;
  passwordBaru?: string;
};

type ProfileState = {
  lastUpdatedAt: string | null;
  updateProfile: (payload: ProfilePayload) => Promise<{ ok: boolean; message: string }>;
  addAddress: (address: Omit<Address, "id">) => Promise<{ ok: boolean; message: string }>;
  updateAddress: (address: Address) => Promise<{ ok: boolean; message: string }>;
  removeAddress: (addressId: string) => Promise<{ ok: boolean; message: string }>;
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      lastUpdatedAt: null,
      updateProfile: async (payload) => {
        const authState = useAuthStore.getState();
        const result = await authState.updateCurrentUserProfile({
          nama: payload.nama,
          email: payload.email,
        });

        if (!result.ok) return result;

        if (payload.passwordBaru) {
          const passwordResult = await authState.updateCurrentUserPassword(
            payload.passwordBaru,
            payload.passwordSaatIni,
          );
          if (!passwordResult.ok) return passwordResult;
        }

        set({ lastUpdatedAt: new Date().toISOString() });
        return { ok: true, message: "Profil berhasil disimpan." };
      },
      addAddress: async (address) => {
        return useAuthStore.getState().addAddress(address);
      },
      updateAddress: async (address) => {
        return useAuthStore.getState().updateAddress(address);
      },
      removeAddress: async (addressId) => {
        return useAuthStore.getState().removeAddress(addressId);
      },
    }),
    {
      name: "lppm-profile",
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
