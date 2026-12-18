"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import {
  adminLoginSchema,
  forgotPasswordSchema,
  loginSchema,
  otpVerificationSchema,
  registerSchema,
  resetPasswordSchema,
  type AdminLoginInput,
  type ForgotPasswordInput,
  type LoginInput,
  type OtpVerificationInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "@/lib/auth";
import { loginAdmin } from "@/stores/admin-store";
import { useAuthStore } from "@/stores/auth-store";

export function useLoginForm() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await login(values.email, values.password);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    router.push("/dashboard");
  });

  return { form, onSubmit };
}

export function useRegisterForm() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nama: "", alamat: "", email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await register(values);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    toast.success("Akun berhasil dibuat.");
    router.replace("/dashboard");
  });

  return { form, onSubmit };
}

export function useForgotPasswordForm() {
  const router = useRouter();
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await requestPasswordReset(values.email);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    router.push("/verify-otp");
  });

  return { form, onSubmit };
}

export function useVerifyOtpForm() {
  const router = useRouter();
  const verifyOtp = useAuthStore((state) => state.verifyOtp);
  const requestPasswordReset = useAuthStore((state) => state.requestPasswordReset);
  const recovery = useAuthStore((state) => state.passwordRecovery);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const form = useForm<OtpVerificationInput>({
    resolver: zodResolver(otpVerificationSchema),
    defaultValues: { otp: "" },
  });

  const onSubmit = form.handleSubmit(async ({ otp: code }) => {
    if (!recovery) return;
    setResendMessage("");
    const result = await verifyOtp(recovery.email, code);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    router.push("/reset-password");
  });

  const resendCode = async () => {
    if (!recovery) return;
    setIsResending(true);
    setResendMessage("");
    form.clearErrors();
    try {
      const result = await requestPasswordReset(recovery.email);
      if (!result.ok) {
        form.setError("root", { message: result.message });
        return;
      }
      form.reset();
      setResendMessage("Permintaan kode baru diproses.");
    } finally {
      setIsResending(false);
    }
  };

  return {
    form,
    recovery,
    isResending,
    resendMessage,
    onSubmit,
    resendCode,
  };
}

export function useResetPasswordForm() {
  const resetPassword = useAuthStore((state) => state.resetPassword);
  const recovery = useAuthStore((state) => state.passwordRecovery);
  const [completed, setCompleted] = useState(false);
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async ({ password }) => {
    if (!recovery) return;
    const result = await resetPassword(recovery.email, password);
    if (!result.ok) {
      form.setError("root", { message: result.message });
      return;
    }
    form.reset();
    setCompleted(true);
  });

  return { form, recovery, completed, onSubmit };
}

export function useAdminLoginForm() {
  const router = useRouter();
  const form = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await loginAdmin(values.email, values.password);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Login berhasil. Selamat datang di Panel Admin.");
    router.push("/admin");
  });

  return { form, onSubmit };
}
