"use client";

import type { ComponentProps, ReactNode } from "react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";
import { authFieldStyle } from "./auth-form-styles";

export function AuthPageHeader({
  title,
  subtitle,
  subtitleClassName,
}: {
  title: string;
  subtitle?: ReactNode;
  subtitleClassName?: string;
}) {
  return (
    <div className="space-y-2 text-center">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {subtitle && <p className={cn("text-sm text-(--home-muted)", subtitleClassName)}>{subtitle}</p>}
    </div>
  );
}

export function AuthRootError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive" role="alert">{message}</p> : null;
}

type AuthFieldBaseProps<TFieldValues extends FieldValues> = {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  label: string;
  placeholder?: string;
  autoComplete?: string;
  messageClassName?: string;
};

export function AuthTextField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  type,
  inputMode,
  autoComplete,
  placeholder,
  inputClassName,
  messageClassName,
  transformValue,
}: AuthFieldBaseProps<TFieldValues> & {
  type?: ComponentProps<typeof Input>["type"];
  inputMode?: ComponentProps<typeof Input>["inputMode"];
  inputClassName?: string;
  transformValue?: (value: string) => string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              type={type}
              inputMode={inputMode}
              autoComplete={autoComplete}
              placeholder={placeholder}
              className={cn("h-12", authFieldStyle, inputClassName)}
              {...field}
              onChange={
                transformValue
                  ? (event) => field.onChange(transformValue(event.target.value))
                  : field.onChange
              }
            />
          </FormControl>
          <FormMessage className={messageClassName} />
        </FormItem>
      )}
    />
  );
}

export function AuthPasswordField<TFieldValues extends FieldValues>({
  control,
  name,
  label,
  autoComplete,
  placeholder,
  messageClassName,
}: AuthFieldBaseProps<TFieldValues>) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <PasswordInput
              autoComplete={autoComplete}
              placeholder={placeholder}
              className={`h-12 ${authFieldStyle}`}
              {...field}
            />
          </FormControl>
          <FormMessage className={messageClassName} />
        </FormItem>
      )}
    />
  );
}
