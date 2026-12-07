"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "vdoclub_cookies";
const EVENT = "vdoclub-cookies";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function CookieBanner() {
  const choice = useSyncExternalStore(subscribe, read, () => "pending");
  if (choice) return null;

  function decide(value: "accepted" | "declined") {
    try {
      localStorage.setItem(KEY, value);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-xl rounded-2xl border border-white/10 bg-[#1a0e05]/95 p-4 text-sm text-cream shadow-2xl backdrop-blur sm:bottom-5"
    >
      <p className="leading-relaxed text-cream/80">
        Usamos cookies essenciais para manter você conectado e o app funcionando.
        Saiba mais na{" "}
        <Link href="/privacidade" className="underline">
          Política de Privacidade
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => decide("declined")}
          className="flex-1 rounded-xl border border-white/20 px-4 py-2 font-medium hover:bg-white/10"
        >
          Recusar
        </button>
        <button
          type="button"
          onClick={() => decide("accepted")}
          className="flex-1 rounded-xl bg-amber-500 px-4 py-2 font-semibold text-black hover:bg-amber-400"
        >
          Aceitar
        </button>
      </div>
    </div>
  );
}
