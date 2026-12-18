import { z } from "zod";

import type { Address } from "@/lib/types";

export const PROVINSI_OPTIONS = [
  "DKI Jakarta",
  "Jawa Barat",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Banten",
  "Lainnya",
] as const;

export const addressSchema = z.object({
  namaPenerima: z.string().min(3, "Nama penerima minimal 3 karakter."),
  telepon: z
    .string()
    .min(10, "Nomor telepon minimal 10 digit.")
    .regex(/^[0-9]+$/, "Nomor telepon hanya boleh angka."),
  alamatLengkap: z.string().min(10, "Alamat lengkap minimal 10 karakter."),
  provinsi: z.string().min(2, "Provinsi wajib dipilih."),
  kota: z.string().min(2, "Kota wajib diisi."),
  kodePos: z
    .string()
    .length(5, "Kode pos harus 5 digit.")
    .regex(/^[0-9]+$/, "Kode pos hanya boleh angka."),
});

export type AddressInput = z.infer<typeof addressSchema>;

export function hasShippingDetails(address: Address): boolean {
  return [address.telepon, address.kota, address.provinsi, address.kodePos].every((value) => Boolean(value.trim()));
}
