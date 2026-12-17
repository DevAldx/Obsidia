/** Avisos breves en la esquina inferior: confirmaciones y errores de acciones. */

import { sound } from "./sound";

export type ToastKind = "success" | "error" | "info";
export interface ToastAction {
  label: string;
  run: () => void;
}
export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  action?: ToastAction;
}

const MAX_TOASTS = 4;

class ToastState {
  list = $state<Toast[]>([]);
  private next = 1;

  push(kind: ToastKind, text: string, ms = kind === "error" ? 6500 : 3500, action?: ToastAction) {
    sound.notify(kind); // solo suena si están activos los sonidos de Navidad
    const id = this.next++;
    this.list = [...this.list.slice(-(MAX_TOASTS - 1)), { id, kind, text, action }];
    setTimeout(() => this.dismiss(id), ms);
  }

  success(text: string, action?: ToastAction, ms = 6000) {
    this.push("success", text, ms, action);
  }

  info(text: string, action?: ToastAction, ms = 3500) {
    this.push("info", text, ms, action);
  }

  /** Acepta cualquier cosa lanzada por `api` y la muestra como error. */
  error(e: unknown, prefix?: string) {
    const msg = e instanceof Error ? e.message : String(e);
    this.push("error", prefix ? `${prefix}: ${msg}` : msg);
  }

  dismiss(id: number) {
    this.list = this.list.filter((t) => t.id !== id);
  }
}

export const toasts = new ToastState();
