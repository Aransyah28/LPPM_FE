"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  getPasswordRuleChecks,
  validateEmailUpdate,
  validatePasswordUpdate,
  type SettingsTab,
} from "@/lib/admin/settings";
import {
  changeAdminEmail,
  changeAdminPassword,
  useAdminStore,
} from "@/stores/admin-store";

export function useAdminSettings() {
  const currentUser = useAdminStore((state) => state.user);
  const [activeTab, setActiveTab] = useState<SettingsTab>("password");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);

  const [newEmail, setNewEmail] = useState("");
  const [emailCurrentPassword, setEmailCurrentPassword] = useState("");
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);

  const passwordRules = getPasswordRuleChecks(newPassword);

  function notifyForgotPassword() {
    toast.info("Fitur lupa password admin akan tersedia di versi mendatang.");
  }

  async function handleSubmitPassword(e: FormEvent) {
    e.preventDefault();

    const validation = validatePasswordUpdate(
      currentPassword,
      newPassword,
      confirmPassword,
    );
    if (!validation.ok) {
      toast.error(validation.message);
      return;
    }

    setIsSubmittingPassword(true);
    try {
      const result = await changeAdminPassword(currentPassword, newPassword);
      if (result.ok) {
        toast.success(result.message);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        toast.error(result.message);
      }
    } finally {
      setIsSubmittingPassword(false);
    }
  }

  async function handleSubmitEmail(e: FormEvent) {
    e.preventDefault();

    const validation = validateEmailUpdate(
      newEmail,
      currentUser?.email,
      emailCurrentPassword,
    );
    if (!validation.ok) {
      toast.error(validation.message);
      return;
    }

    setIsSubmittingEmail(true);
    try {
      const result = await changeAdminEmail(
        emailCurrentPassword,
        validation.cleanEmail,
      );
      if (result.ok) {
        toast.success(result.message);
        setNewEmail("");
        setEmailCurrentPassword("");
      } else {
        toast.error(result.message);
      }
    } finally {
      setIsSubmittingEmail(false);
    }
  }

  return {
    activeTab,
    setActiveTab,
    currentEmail: currentUser?.email || "",
    passwordForm: {
      currentPassword,
      setCurrentPassword,
      newPassword,
      setNewPassword,
      confirmPassword,
      setConfirmPassword,
      isSubmitting: isSubmittingPassword,
      rules: passwordRules,
      onSubmit: handleSubmitPassword,
      onForgotPassword: notifyForgotPassword,
    },
    emailForm: {
      newEmail,
      setNewEmail,
      currentPassword: emailCurrentPassword,
      setCurrentPassword: setEmailCurrentPassword,
      isSubmitting: isSubmittingEmail,
      onSubmit: handleSubmitEmail,
    },
  };
}
