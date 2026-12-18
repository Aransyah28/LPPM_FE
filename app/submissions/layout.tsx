import { AdminGuard } from "@/components/guards/admin-guard";

export default function SubmissionLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
