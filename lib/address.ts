import type { Address } from "@/lib/types";

export function hasShippingDetails(address: Address): boolean {
  return [address.telepon, address.kota, address.provinsi, address.kodePos].every((value) => Boolean(value.trim()));
}
