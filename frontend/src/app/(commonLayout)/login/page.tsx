"use client";

import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LoginForm } from "@/components/modules/Auth/LoginForm";

export default function LoginPage() {
  const { t } = useLanguage();

  return (
    <section className="relative flex min-h-[calc(100vh-9rem)] items-center justify-center overflow-hidden bg-[#f7faf8] px-5 py-16 sm:px-8">
      <div className="pointer-events-none absolute -left-32 top-10 size-80 rounded-full bg-[#dcefe8]/70 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 size-96 rounded-full bg-[#fff0e8] blur-3xl" />

      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="mx-auto mb-8 flex w-fit items-center gap-2 text-sm font-semibold text-[#4c9079] transition-colors hover:text-[#163c35]"
        >
          <ArrowLeft className="size-4" />
          Back to home
        </Link>

        <div className="rounded-[2rem] border border-[#d9e8e1] bg-white p-7 shadow-xl shadow-[#163c35]/8 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#163c35] text-white shadow-lg shadow-[#163c35]/15">
              <BriefcaseBusiness className="size-5" />
            </span>
            <h1 className="mt-6 text-3xl font-semibold tracking-[-0.05em] text-[#153a33]">
              {t("loginTitle")}
            </h1>
            <p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">
              {t("loginDescription")}
            </p>
          </div>
          <LoginForm />

          <p className="mt-6 text-center text-[11px] leading-5 text-slate-400">
            <Link className="text-[#4c9079] hover:underline" href="/forget-password">
              Forgot password?
            </Link>
            <span className="mx-2">·</span>
            <Link className="text-[#4c9079] hover:underline" href="/register">
              Create an organization
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
