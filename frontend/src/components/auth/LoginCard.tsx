"use client";

import Image from "next/image";
import { LoginForm } from "./LoginForm";
import { useAuth } from "@/hooks/useAuth";
import bgImage from "@/image/bg.png";

export function LoginCard() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Fond : image en cover (style login.webp) */}
      <div className="absolute inset-0 z-0">
        <Image
          src={bgImage}
          alt=""
          fill
          className="object-cover"
          priority
          sizes="100vw"
        />
      </div>

      {/* En-tête : Logo en haut à gauche */}
      <header className="relative z-10 flex-shrink-0 pt-6 pl-6 md:pl-10">
        <span className="text-lg font-bold text-white drop-shadow-sm">Logo</span>
      </header>

      {/* Formulaire : zone centre-gauche pour ne pas masquer l'illustration (personnages en bas à droite) */}
      <div className="relative z-10 flex-1 flex items-center justify-start md:justify-center p-4 md:p-8 md:pl-16 lg:pl-24">
        <div className="w-full max-w-md rounded-2xl shadow-xl bg-white/95 backdrop-blur-sm border border-white/20 p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-800">
              Login Your Account
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Hey, Enter your details to get sign in to your account
            </p>
          </div>
          <LoginForm onLogin={login} />
        </div>
      </div>
    </div>
  );
}
