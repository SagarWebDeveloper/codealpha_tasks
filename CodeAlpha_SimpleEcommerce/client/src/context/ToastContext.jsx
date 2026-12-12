import { createContext, useCallback, useMemo, useState } from 'react';

export const ToastContext = createContext(null);

let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (type, message) => {
      const id = ++idCounter;
      setToasts((current) => [...current, { id, type, message }]);
      window.setTimeout(() => remove(id), 4000);
    },
    [remove]
  );

  const success = useCallback((message) => push('success', message), [push]);
  const error = useCallback((message) => push('error', message), [push]);
  const info = useCallback((message) => push('info', message), [push]);

  const value = useMemo(
    () => ({ toasts, remove, success, error, info }),
    [toasts, remove, success, error, info]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
