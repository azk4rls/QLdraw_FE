import Link from "next/link"
import type { Metadata } from "next"
import { AuthForm } from "@/components/auth/auth-form"
import { Logo } from "@/components/brand/logo"

export const metadata: Metadata = {
  title: "Sign in",
}

export default function SignInPage() {
  return (
    <div className="ql-grid flex min-h-svh flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl bg-card p-6 shadow-elevated ring-1 ring-foreground/10">
        <div className="mb-6 flex flex-col items-center gap-3">
          <Logo withWordmark={false} size="lg" />
          <div className="text-center">
            <h1 className="text-xl font-bold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              The case files are still open.
            </p>
          </div>
        </div>
        <AuthForm mode="sign-in" />
        <p className="mt-4 text-center text-sm text-muted-foreground">
          New to QLdraw?{" "}
          <Link href="/sign-up" className="font-medium text-ql-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
