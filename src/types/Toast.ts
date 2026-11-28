export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  /** A toast with the same key replaces the one on screen instead of stacking under it. */
  key?: string;
}

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  action?: ToastAction;
  key?: string;
}

export type ShowToastFn = (text: string, variant?: ToastVariant, action?: ToastAction, options?: ToastOptions) => void;
