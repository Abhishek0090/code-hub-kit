import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import ForgotForm from "./ForgotForm";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one.">
      <ForgotForm />
    </AuthShell>
  );
}
