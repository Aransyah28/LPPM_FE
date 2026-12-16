"use client";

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
    router.push("/admin/pengajuan");
  };

  return (
    <AdminGuestGuard>
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-100 px-6 py-10">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg md:grid-cols-12">
          {/* Left Identity Panel */}
          <aside className="flex flex-col justify-between gap-8 bg-slate-900 p-8 text-white md:col-span-5 md:p-10">
            <div className="space-y-6">
              <div className="flex items-center gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
                  <BookOpen className="size-5" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-base font-medium leading-6 text-white">
                    UPNVJ Press
                  </p>
                  <p className="text-xs font-normal leading-4 text-slate-300">
                    LPPM E-Commerce Admin
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-slate-800 pt-6">
                <p className="text-base font-medium leading-6 text-white">
                  Pusat kendali publikasi dan transaksi buku akademik.
                </p>
                <p className="text-xs font-normal leading-5 text-slate-300">
                  Masuk menggunakan akun administrator resmi untuk mengelola alur penerbitan LPPM hingga pemenuhan pesanan.
                </p>
              </div>

              <ul className="space-y-3 text-xs font-normal leading-5 text-slate-200">
                {ADMIN_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-blue-400"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center gap-2.5 border-t border-slate-800 pt-5 text-xs font-normal leading-5 text-slate-300">
              <ShieldCheck className="size-4 shrink-0 text-blue-400" aria-hidden="true" />
              <span>Akses terbatas khusus pengelola terotorisasi LPPM.</span>
            </div>
          </aside>

          {/* Right Form Panel */}
          <main className="flex flex-col justify-center bg-white p-8 md:col-span-7 md:p-10">
            <div className="w-full space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-blue-700">
                  Portal Administrator
                </p>
                <h1 className="text-2xl font-bold leading-8 tracking-tight text-slate-900">
                  Login Admin
                </h1>
                <p className="text-sm font-normal leading-5 text-slate-600">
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
                        <FormLabel className="text-xs font-medium text-slate-800">
                          Email Administrator
                        </FormLabel>
                        <FormControl>
                          <InputWithIcon
                            icon={Mail}
                            type="email"
                            autoComplete="email"
                            placeholder="nama@upnvj.ac.id"
                            className="h-10 rounded-lg border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500"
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
                          <FormLabel className="text-xs font-medium text-slate-800">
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
                            className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
                          >
                            Lupa Password?
                          </Link>
                        </div>
                        <FormControl>
                          <PasswordInput
                            leftIcon={LockKeyhole}
                            autoComplete="current-password"
                            placeholder="Masukkan password"
                            className="h-10 rounded-lg border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-500"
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
                    className="h-10 w-full rounded-lg bg-blue-600 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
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
