"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AdminContentSkeleton,
  AdminShellSkeleton,
} from "@/components/admin/admin-loading-skeleton";
import {
  adminToken,
  hasCachedAdminData,
  loadAdminPage,
  useAdminStore,
} from "@/stores/admin-store";

interface AdminGuardProps {
  children: React.ReactNode;
  renderShell?: (mainContent: React.ReactNode) => React.ReactNode;
}

export function AdminGuard({ children, renderShell }: AdminGuardProps) {
  const path = usePathname();
  const router = useRouter();
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{ path: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const user = useAdminStore((state) => state.user);
  const hasCache = useAdminStore((state) => hasCachedAdminData(path, state));
  const error = errorState?.path === path ? errorState.message : "";

  useEffect(() => {
    const controller = new AbortController();
    if (!adminToken()) {
      router.replace("/admin/login");
      return;
    }
    loadAdminPage(path, controller.signal)
      .then(() => {
        if (!controller.signal.aborted) {
          setErrorState(null);
          setLoadedPath(path);
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (!adminToken()) router.replace("/admin/login");
        else if (!hasCachedAdminData(path, useAdminStore.getState())) {
          setErrorState({ path, message: err.message });
        }
      });
    return () => controller.abort();
  }, [path, router, attempt]);

  useEffect(() => {
    if (loadedPath === path && !user) {
      router.replace("/admin/login");
    }
  }, [loadedPath, path, user, router]);

  if (!user) {
    if (error) {
      return (
        <div role="alert" className="p-8 text-sm text-slate-700">
          {error}{" "}
          <button
            type="button"
            className="font-medium text-blue-600 underline"
            onClick={() => {
              setErrorState(null);
              setAttempt((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </div>
      );
    }
    return <AdminShellSkeleton path={path} />;
  }

  const isReady = hasCache || loadedPath === path;

  const mainContent = error && !hasCache ? (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 bg-white p-6 text-sm text-slate-700"
    >
      {error}{" "}
      <button
        type="button"
        className="font-medium text-blue-600 underline"
        onClick={() => {
          setErrorState(null);
          setAttempt((value) => value + 1);
        }}
      >
        Coba lagi
      </button>
    </div>
  ) : !isReady ? (
    <AdminContentSkeleton path={path} />
  ) : (
    children
  );

  return renderShell ? <>{renderShell(mainContent)}</> : <>{mainContent}</>;
}
