"use client";

import { useEffect } from "react";

export function ReadyAlert({ token, orderNumber }: { token: string; orderNumber: number }) {
  useEffect(() => {
    const previousTitle = document.title;
    const readyTitle = `🍦 ¡Listo! · Pedido #${String(orderNumber).padStart(3, "0")}`;
    document.title = readyTitle;

    try {
      const key = `ready-alert:${token}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        navigator.vibrate?.([200, 100, 200]);
      }
    } catch {
      // El aviso visual y el título funcionan aunque el navegador bloquee estas API.
    }

    return () => {
      if (document.title === readyTitle) document.title = previousTitle;
    };
  }, [token, orderNumber]);

  return null;
}
