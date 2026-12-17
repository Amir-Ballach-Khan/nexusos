
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Aperture,
  ArrowRight,
  Eye,
  EyeOff,
  Fingerprint,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  async function handleSubmit(
  e: React.FormEvent<HTMLFormElement>
 ) {
  e.preventDefault();

  if (isLoading) return;

  setIsLoading(true);

  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: email.trim(),
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.detail || "Unable to sign in."
      );
    }

    toast.success("Welcome to NexusOS", {
      description: "You have successfully signed in.",
    });

    router.push("/dashboard");
    router.refresh();
  } catch (error) {
    toast.error("Sign-in failed", {
      description:
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
    });
  } finally {
    setIsLoading(false);
  }
 }
  return (
    <main className="grid min-h-screen bg-[#f5f6f8] lg:grid-cols-[1.05fr_.95fr]">

      {/* Left branding panel */}
      <section className="relative hidden overflow-hidden bg-[#101827] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="orb orb-a -left-20 top-20" />
        <div className="orb orb-b bottom-20 right-10" />

        <Link href="/" className="relative z-10 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7185ff] to-[#4359e9]">
            <Aperture size={21} />
          </span>

          <span className="text-lg font-semibold tracking-tight">
            Nexus<span className="text-[#91a4ff]">OS</span>
          </span>
        </Link>

        <div className="relative z-10 max-w-xl">
          <span className="eyebrow !text-[#8fa1c4]">
            THE OPERATING SYSTEM FOR ORGANIZATIONS
          </span>

          <h1 className="mt-6 text-5xl font-semibold leading-[1.08] tracking-[-.06em]">
            Move work forward.
            <br />
            <span className="gradient-text">Together.</span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-slate-400">
            A connected command environment for teams, decisions and the work
            that matters.
          </p>

          <div className="mt-12 grid max-w-md grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[.05] p-4">
              <Fingerprint className="text-[#8ea2ff]" size={20} />

              <p className="mt-4 text-xs font-semibold">
                One connected view
              </p>

              <p className="mt-1 text-[10px] text-slate-500">
                People, projects and progress.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[.05] p-4">
              <ShieldCheck className="text-[#55d0d1]" size={20} />

              <p className="mt-4 text-xs font-semibold">
                Accountable decisions
              </p>

              <p className="mt-1 text-[10px] text-slate-500">
                Clear ownership and context.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-500">
          <span>© 2026 NexusOS</span>

          <span className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            Systems operational
          </span>
        </div>
      </section>

      {/* Right login panel */}
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[390px]">

          {/* Mobile branding */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#526dff] text-white">
              <Aperture size={19} />
            </span>

            <b>NexusOS</b>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <span className="eyebrow">WELCOME BACK</span>

            <h2 className="mt-3 text-3xl font-semibold tracking-[-.05em]">
              Sign in to your
              <br />
              workspace.
            </h2>

            <p className="mt-3 text-xs leading-6 text-slate-500">
              Continue where your organization left off.
            </p>
          </div>

          {/* Login form */}
          <form
             onSubmit={handleSubmit}
             className="space-y-5"
            >
            {/* Email */}
            <label className="block">
              <span className="mb-2 block text-[10px] font-semibold text-slate-600">
                WORK EMAIL
              </span>

              <span className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 focus-within:border-[#526dff]">
                <Mail size={15} className="text-slate-400" />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.com"
                  className="w-full bg-transparent text-xs outline-none placeholder:text-slate-300"
                />
              </span>
            </label>

            {/* Password */}
            <label className="block">
              <span className="mb-2 block text-[10px] font-semibold text-slate-600">
                PASSWORD
              </span>

              <span className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 focus-within:border-[#526dff]">
                <LockKeyhole size={15} className="text-slate-400" />

                <input
                  required
                  minLength={6}
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent text-xs outline-none placeholder:text-slate-300"
                />

                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="text-slate-400"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </span>
            </label>

            {/* Forgot password */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  toast("Password recovery", {
                    description:
                      "Password recovery will be connected to your authentication service.",
                  })
                }
                className="text-[10px] font-semibold text-[#526dff]"
              >
                Forgot password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#526dff] text-xs font-semibold text-white shadow-lg shadow-[#526dff]/20 transition hover:-translate-y-0.5 hover:bg-[#4059ec] disabled:cursor-not-allowed disabled:opacity-60"
            >
             {isLoading ? "Signing in..." : "Sign in"}

             {!isLoading && <ArrowRight size={14} />}
            </button>
          </form>

          {/* Divider */}
          <div className="my-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />

            <span className="text-[9px] text-slate-400">
              SECURE WORKSPACE ACCESS
            </span>

            <span className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Demo notice */}
          <p className="text-center text-[10px] leading-5 text-slate-400">
           Secure authentication powered by NexusOS.
          </p>

          {/* Security footer */}
          <div className="mt-10 flex items-center justify-center gap-2 text-[9px] text-slate-400">
            <ShieldCheck size={13} />
            Protected workspace · NexusOS
          </div>
        </div>
      </section>
    </main>
  );
}
