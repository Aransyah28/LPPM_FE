"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useAuthStore } from "@/stores/auth-store";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";

const loginSchema = z.object({
  email: z.email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

type LoginInput = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginInput) => {
    const result = await login(values.email, values.password);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Masuk ke LPPM Store
        </h1>
        <p className="text-sm text-(--home-muted)">
          Gunakan email dan kata sandi akun Anda.
        </p>
      </div>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    autoComplete="email"
                    placeholder="nama@email.com"
                  className={`h-12 ${authFieldStyle}`}
                    {...field}
                  />
                </FormControl>
                <FormMessage className="min-h-0" />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Kata sandi</FormLabel>
                <FormControl>
                <PasswordInput
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  className={`h-12 ${authFieldStyle}`}
                  {...field}
                />
                </FormControl>
                <FormMessage className="min-h-0" />
              </FormItem>
            )}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="submit"
              disabled={form.formState.isSubmitting}
              className={authSubmitStyle}
            >
              {form.formState.isSubmitting ? "Memproses..." : "Masuk"}
            </Button>
            <Link href="/forgot-password" className="text-sm font-medium text-(--home-accent) hover:underline">
              Lupa kata sandi?
            </Link>
          </div>
        </form>
      </Form>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-(--home-line) pt-4">
        <p className="text-sm text-(--home-muted)">Belum punya akun?</p>
        <Link href="/register" className="inline-flex min-h-10 items-center rounded-sm border border-(--home-accent) px-4 text-sm font-semibold text-(--home-accent) hover:bg-(--home-paper)">
          Daftar akun
        </Link>
      </div>
    </div>
  );
}
