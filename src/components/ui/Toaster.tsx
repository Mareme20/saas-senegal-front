'use client';
import { create } from 'zustand';
import { cn } from '@/lib/utils';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { useEffect } from 'react';

type ToastType = 'success' | 'error' | 'info';
interface Toast { id: string; type: ToastType; message: string; }

interface ToastStore {
  toasts: Toast[];
  add: (type: ToastType, message: string) => void;
  remove: (id: string) => void;
}

export const useToast = create<ToastStore>((set) => ({
  toasts: [],
  add: (type, message) => {
    const id = Math.random().toString(36).slice(2);
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4000);
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  success: (msg: string) => useToast.getState().add('success', msg),
  error: (msg: string) => useToast.getState().add('error', msg),
  info: (msg: string) => useToast.getState().add('info', msg),
};

const icons = { success: CheckCircle, error: AlertCircle, info: Info };
const styles = {
  success: 'bg-white border-emerald-200 text-emerald-800',
  error: 'bg-white border-red-200 text-red-800',
  info: 'bg-white border-blue-200 text-blue-800',
};
const iconColors = { success: 'text-emerald-500', error: 'text-red-500', info: 'text-blue-500' };

function ToastItem({ toast: t }: { toast: Toast }) {
  const { remove } = useToast();
  const Icon = icons[t.type];
  return (
    <div className={cn(
      'flex items-start gap-3 p-4 rounded-xl border shadow-lg max-w-sm animate-slide-in-right',
      styles[t.type]
    )}>
      <Icon className={cn('h-5 w-5 mt-0.5 flex-shrink-0', iconColors[t.type])} />
      <p className="flex-1 text-sm font-medium">{t.message}</p>
      <button onClick={() => remove(t.id)} className="opacity-50 hover:opacity-100 transition-opacity">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function Toaster() {
  const { toasts } = useToast();
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => <ToastItem key={t.id} toast={t} />)}
    </div>
  );
}
