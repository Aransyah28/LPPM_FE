"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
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
import { useAuthStore } from "@/stores/auth-store";
import { authFieldStyle, authSubmitStyle } from "../auth-form-styles";
import { RecoveryHeading } from "../recovery-content";

const forgotSchema = z.object({
  email: z.string().trim().email("Format email tidak valid.").max(255),
});

type ForgotInput = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const form = useForm<ForgotInput>({
    resolver: zodResolver(forgotSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (values: ForgotInput) => {
    const result = await requestPasswordReset(values.email);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }

    router.push("/verify-otp");
  };

  return (
    <div className="space-y-6">
      <RecoveryHeading title="Lupa kata sandi?">
        Masukkan email akun Anda untuk meminta kode verifikasi.
      </RecoveryHeading>
      <Form {...form}>
        <form noValidate className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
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
          {form.formState.errors.root?.message && (
            <p className="text-sm text-destructive" role="alert">{form.formState.errors.root.message}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" disabled={form.formState.isSubmitting} className={authSubmitStyle}>
              {form.formState.isSubmitting ? "Memproses..." : "Minta kode"}
            </Button>
            <Link href="/login" className="text-sm font-semibold text-(--home-accent) hover:underline">
              Kembali ke login
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}
