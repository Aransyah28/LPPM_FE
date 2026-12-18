"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { addressSchema, type AddressInput } from "@/lib/shop/address";
import {
  basicInfoSchema,
  keamananSchema,
  type BasicInfoInput,
  type KeamananInput,
} from "@/lib/shop/profile";
import type { Address } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";

export function useProfilePage() {
  const user = useAuthStore((state) => state.getCurrentUser());
  const updateCurrentUserProfile = useAuthStore((state) => state.updateCurrentUserProfile);
  const updateCurrentUserPassword = useAuthStore((state) => state.updateCurrentUserPassword);
  const addAddress = useAuthStore((state) => state.addAddress);
  const updateAddress = useAuthStore((state) => state.updateAddress);
  const removeAddress = useAuthStore((state) => state.removeAddress);

  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"identitas" | "keamanan">("identitas");
  const [isAddressSheetOpen, setIsAddressSheetOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const addressForm = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      namaPenerima: "",
      telepon: "",
      alamatLengkap: "",
      provinsi: "",
      kota: "",
      kodePos: "",
    },
  });

  useEffect(() => {
    if (isAddressSheetOpen) {
      addressForm.reset(
        editingAddress
          ? {
              namaPenerima: editingAddress.namaPenerima,
              telepon: editingAddress.telepon,
              alamatLengkap: editingAddress.alamatLengkap,
              provinsi: editingAddress.provinsi,
              kota: editingAddress.kota,
              kodePos: editingAddress.kodePos,
            }
          : {
              namaPenerima: "",
              telepon: "",
              alamatLengkap: "",
              provinsi: "",
              kota: "",
              kodePos: "",
            },
      );
    }
  }, [isAddressSheetOpen, editingAddress, addressForm]);

  const handleOpenAddSheet = () => {
    setEditingAddress(null);
    setIsAddressSheetOpen(true);
  };

  const handleOpenEditSheet = (address: Address) => {
    setEditingAddress(address);
    setIsAddressSheetOpen(true);
  };

  const onAddressSubmit = async (values: AddressInput) => {
    const result = editingAddress
      ? await updateAddress({ ...values, id: editingAddress.id })
      : await addAddress(values);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(result.message);
    setIsAddressSheetOpen(false);
  };

  const handleRemoveAddress = async (addressId: string) => {
    const result = await removeAddress(addressId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
  };

  const markUpdated = () => setLastUpdatedAt(new Date().toISOString());

  return {
    user,
    alamatList: user?.alamatList ?? [],
    lastUpdatedAt,
    activeTab,
    setActiveTab,
    isAddressSheetOpen,
    setIsAddressSheetOpen,
    editingAddress,
    addressForm,
    updateCurrentUserProfile,
    updateCurrentUserPassword,
    handleOpenAddSheet,
    handleOpenEditSheet,
    onAddressSubmit,
    handleRemoveAddress,
    markUpdated,
  };
}

export function useProfileIdentityForm(params: {
  initialNama: string;
  initialEmail: string;
  onSaveBasicInfo: (payload: { nama: string; email: string }) => Promise<{ ok: boolean; message: string }>;
  onUpdated: () => void;
}) {
  const [isEditingBasicInfo, setIsEditingBasicInfo] = useState(false);

  const basicInfoForm = useForm<BasicInfoInput>({
    resolver: zodResolver(basicInfoSchema),
    defaultValues: {
      nama: params.initialNama,
      email: params.initialEmail,
    },
  });

  const onBasicInfoSubmit = basicInfoForm.handleSubmit(async (values) => {
    const result = await params.onSaveBasicInfo({ nama: values.nama, email: values.email });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    params.onUpdated();
    toast.success(result.message);
    setIsEditingBasicInfo(false);
    basicInfoForm.reset({ nama: values.nama, email: values.email });
  });

  const cancelEditing = () => {
    basicInfoForm.reset();
    setIsEditingBasicInfo(false);
  };

  return {
    isEditingBasicInfo,
    setIsEditingBasicInfo,
    basicInfoForm,
    onBasicInfoSubmit,
    cancelEditing,
  };
}

export function useProfileSecurityForm(params: {
  onSavePassword: (password: string, currentPassword?: string) => Promise<{ ok: boolean; message: string }>;
  onUpdated: () => void;
}) {
  const [isEditingKeamanan, setIsEditingKeamanan] = useState(false);

  const keamananForm = useForm<KeamananInput>({
    resolver: zodResolver(keamananSchema),
    defaultValues: {
      passwordSaatIni: "",
      passwordBaru: "",
      confirmPasswordBaru: "",
    },
  });

  const onKeamananSubmit = keamananForm.handleSubmit(async (values) => {
    const nextPassword = values.passwordBaru?.trim();
    if (!nextPassword) {
      toast.info("Tidak ada perubahan kata sandi.");
      setIsEditingKeamanan(false);
      return;
    }

    const result = await params.onSavePassword(
      nextPassword,
      values.passwordSaatIni?.trim() || undefined,
    );

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    params.onUpdated();
    toast.success("Kata sandi berhasil diperbarui.");
    setIsEditingKeamanan(false);
    keamananForm.reset();
  });

  const cancelEditing = () => {
    keamananForm.reset();
    setIsEditingKeamanan(false);
  };

  return {
    isEditingKeamanan,
    setIsEditingKeamanan,
    keamananForm,
    onKeamananSubmit,
    cancelEditing,
  };
}
