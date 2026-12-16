"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpen,
  CheckCircle2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { AdminGuestGuard } from "@/components/guards/admin-guest-guard";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { InputWithIcon } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { loginAdmin } from "@/stores/admin-store";

const adminLoginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

type AdminLoginInput = z.infer<typeof adminLoginSchema>;

const ADMIN_HIGHLIGHTS = [
  "Verifikasi pengajuan publish dan terbitkan naskah ke katalog.",
  "Kelola produk, stok draft, kategori, dan rincian pesanan.",
  "Pantau ringkasan pendapatan dan laporan performa penjualan.",
];

export default function AdminLoginPage() {
  const router = useRouter();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("admin-theme");
    return () => {
      root.classList.remove("admin-theme");
    };
  }, []);

  const form = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: AdminLoginInput) => {
    const result = await loginAdmin(values.email, values.password);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Login berhasil. Selamat datang di Panel Admin.");
    router.push("/admin");
  };

  return (
    <AdminGuestGuard>
      <div className="flex min-h-screen w-full items-center justify-center bg-sidebar px-6 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-border bg-card shadow-xs md:grid-cols-12">
          {/* Left Identity Panel */}
          <aside className="flex flex-col justify-between gap-8 border-b border-border bg-muted/40 p-8 text-foreground md:col-span-5 md:border-b-0 md:border-r md:p-10">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <BookOpen className="size-4" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold leading-5 text-foreground">
                    UPNVJ Press
                  </p>
                  <p className="text-xs font-normal leading-4 text-muted-foreground">
                    LPPM E-Commerce Admin
                  </p>
                </div>
              </div>

              <div className="space-y-2 border-t border-border pt-6">
                <p className="text-base font-semibold leading-6 text-foreground">
                  Pusat kendali publikasi dan transaksi buku akademik.
                </p>
                <p className="text-sm font-normal leading-5 text-muted-foreground">
                  Masuk menggunakan akun administrator resmi untuk mengelola alur penerbitan LPPM hingga pemenuhan pesanan.
                </p>
              </div>

              <ul className="space-y-2.5 text-xs font-normal leading-5 text-muted-foreground">
                {ADMIN_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-foreground"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center gap-2.5 border-t border-border pt-5 text-xs font-normal leading-5 text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>Akses terbatas khusus pengelola terotorisasi LPPM.</span>
            </div>
          </aside>

          {/* Right Form Panel */}
          <main className="flex flex-col justify-center bg-card p-8 md:col-span-7 md:p-10">
            <div className="w-full space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Portal Administrator
                </p>
                <h1 className="text-2xl font-bold leading-8 tracking-tight text-foreground">
                  Login Admin
                </h1>
                <p className="text-sm font-normal leading-5 text-muted-foreground">
                  Masukkan email dan password Anda untuk mengakses dashboard.
                </p>
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="text-sm font-medium text-foreground">
                          Email Administrator
                        </FormLabel>
                        <FormControl>
                          <InputWithIcon
                            icon={Mail}
                            type="email"
                            autoComplete="email"
                            placeholder="nama@upnvj.ac.id"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs font-normal" />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <div className="flex items-center justify-between gap-4">
                          <FormLabel className="text-sm font-medium text-foreground">
                            Password
                          </FormLabel>
                          <Link
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              toast.info(
                                "Hubungi Administrator LPPM untuk reset password admin."
                              );
                            }}
                            className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                          >
                            Lupa Password?
                          </Link>
                        </div>
                        <FormControl>
                          <PasswordInput
                            leftIcon={LockKeyhole}
                            autoComplete="current-password"
                            placeholder="Masukkan password"
                            className="h-9 rounded-md border-input bg-background text-sm text-foreground placeholder:text-muted-foreground"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className="text-xs font-normal" />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className="w-full"
                  >
                    {form.formState.isSubmitting ? "Memproses..." : "Masuk ke Panel Admin"}
                  </Button>
                </form>
              </Form>
            </div>
          </main>
        </div>
      </div>
    </AdminGuestGuard>
  );
}
