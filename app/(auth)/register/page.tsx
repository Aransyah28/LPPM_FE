"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/stores/auth-store";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";

const registerSchema = z.object({
  nama: z.string().trim().min(3, "Nama minimal 3 karakter.").max(160),
  alamat: z.string().trim().min(10, "Alamat lengkap minimal 10 karakter.").max(500),
  email: z.string().trim().email("Format email tidak valid.").max(255),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
});

type RegisterInput = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nama: "", alamat: "", email: "", password: "" },
  });

  const onSubmit = async (values: RegisterInput) => {
    const result = await register(values);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }

    toast.success("Akun berhasil dibuat.");
    router.replace("/dashboard");
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Daftar akun LPPM Store</h1>
      </div>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            control={form.control}
            name="nama"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nama lengkap</FormLabel>
                <FormControl>
                  <Input autoComplete="name" placeholder="Masukkan nama lengkap" className={`h-12 ${authFieldStyle}`} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="alamat"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Alamat</FormLabel>
                <FormControl>
                  <Textarea
                    autoComplete="street-address"
                    placeholder="Contoh: Jl. Melati No. 10, Kelurahan Sukamaju"
                    className={`min-h-20 ${authFieldStyle}`}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" placeholder="nama@email.com" className={`h-12 ${authFieldStyle}`} {...field} />
                </FormControl>
                <FormMessage />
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
                    autoComplete="new-password"
                    placeholder="Minimal 6 karakter"
                    className={`h-12 ${authFieldStyle}`}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {form.formState.errors.root?.message && (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          )}
          <Button type="submit" disabled={form.formState.isSubmitting} className={authSubmitStyle}>
            {form.formState.isSubmitting ? "Memproses..." : "Daftar akun"}
          </Button>
        </form>
      </Form>
      <p className="border-t border-(--home-line) pt-4 text-sm text-(--home-muted)">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-semibold text-(--home-accent) hover:underline">Masuk</Link>
      </p>
    </div>
  );
}
