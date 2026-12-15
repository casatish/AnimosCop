/** Lightweight toast system mirroring the source app's DOM toasts. */

type ToastKind = 'info' | 'success' | 'warn';

const KIND_CLASSES: Record<ToastKind, string> = {
  info: 'bg-zinc-900/95 border-zinc-700 text-zinc-100',
  success: 'bg-emerald-950/95 border-emerald-600/60 text-emerald-100',
  warn: 'bg-amber-950/95 border-amber-600/60 text-amber-100',
};

export function showToast(kind: ToastKind, message: string): void {
  if (typeof document === 'undefined') return;
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `px-4 py-2 rounded-lg border text-[12px] font-medium shadow-lg backdrop-blur transition-opacity duration-300 ${KIND_CLASSES[kind]}`;
  el.textContent = message;
  el.style.opacity = '0';
  container.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = '1';
  });
  window.setTimeout(() => {
    el.style.opacity = '0';
    window.setTimeout(() => el.remove(), 320);
  }, 2400);
}

export const toast = {
  info: (msg: string) => showToast('info', msg),
  success: (msg: string) => showToast('success', msg),
  warn: (msg: string) => showToast('warn', msg),
};