import { AuthForm } from "@/components/AuthForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-[80vh] items-center justify-center py-10">
      <AuthForm mode="register" />
    </main>
  );
}