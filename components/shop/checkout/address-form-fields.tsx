"use client";

import type { Control } from "react-hook-form";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PROVINSI_OPTIONS, type AddressInput } from "@/lib/shop/address";
import { cn } from "@/lib/utils";

type AddressFormFieldsProps = {
  control: Control<AddressInput>;
  gridGapClassName?: string;
  labelClassName?: string;
  inputClassName?: string;
  textareaClassName?: string;
  selectTriggerClassName?: string;
  selectContentClassName?: string;
  addressLabel?: string;
  addressRows?: number;
  namePlaceholder?: string;
  phonePlaceholder?: string;
  addressPlaceholder?: string;
  kotaPlaceholder?: string;
  kodePosPlaceholder?: string;
};

export function AddressFormFields({
  control,
  gridGapClassName = "gap-4",
  labelClassName = "text-xs font-medium text-(--home-muted)",
  inputClassName,
  textareaClassName,
  selectTriggerClassName,
  selectContentClassName,
  addressLabel = "Alamat Lengkap (Jalan, RT/RW, Gedung)",
  addressRows = 3,
  namePlaceholder,
  phonePlaceholder = "081234567890",
  addressPlaceholder,
  kotaPlaceholder,
  kodePosPlaceholder,
}: AddressFormFieldsProps) {
  return (
    <>
      <div className={cn("grid sm:grid-cols-2", gridGapClassName)}>
        <FormField
          control={control}
          name="namaPenerima"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelClassName}>Nama Penerima</FormLabel>
              <FormControl>
                <Input placeholder={namePlaceholder} className={inputClassName} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="telepon"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelClassName}>Nomor Telepon</FormLabel>
              <FormControl>
                <Input placeholder={phonePlaceholder} className={inputClassName} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={control}
        name="alamatLengkap"
        render={({ field }) => (
          <FormItem>
            <FormLabel className={labelClassName}>{addressLabel}</FormLabel>
            <FormControl>
              <Textarea
                rows={addressRows}
                placeholder={addressPlaceholder}
                className={cn("resize-none", textareaClassName)}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className={cn("grid sm:grid-cols-2", gridGapClassName)}>
        <FormField
          control={control}
          name="provinsi"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelClassName}>Provinsi</FormLabel>
              <FormControl>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className={cn("w-full", selectTriggerClassName)}>
                    <SelectValue placeholder="Pilih provinsi" />
                  </SelectTrigger>
                  <SelectContent className={selectContentClassName}>
                    {PROVINSI_OPTIONS.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="kota"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelClassName}>Kota/Kabupaten</FormLabel>
              <FormControl>
                <Input placeholder={kotaPlaceholder} className={inputClassName} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={control}
        name="kodePos"
        render={({ field }) => (
          <FormItem>
            <FormLabel className={labelClassName}>Kode Pos</FormLabel>
            <FormControl>
              <Input placeholder={kodePosPlaceholder} className={inputClassName} {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
