import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <aside id="toast" aria-label="Notificações do sistema" aria-live="polite">
      {toasts.map((t) => {
        const isError =
          t.type === 'error' ||
          /erro|inválid|não foi possível|falh/i.test(t.msg);
        const isWarn =
          t.type === 'warning' || /aviso|atenção|mínimo/i.test(t.msg);

        return (
          <div
            key={t.id}
            className="toast-item"
            style={{
              borderLeftColor: isError
                ? 'var(--danger)'
                : isWarn
                  ? '#f59e0b'
                  : 'var(--pri)'
            }}
          >
            <div className="toast-icon">
              {isError ? (
                <AlertCircle size={20} color="var(--danger)" />
              ) : isWarn ? (
                <AlertCircle size={20} color="#f59e0b" />
              ) : (
                <CheckCircle2 size={20} color="var(--pri)" />
              )}
            </div>
            <div style={{ flex: 1, lineHeight: 1.4 }}>{t.msg}</div>
            {onDismiss && (
              <button
                type="button"
                className="btn ghost sm"
                style={{ padding: 4 }}
                onClick={() => onDismiss(t.id)}
                aria-label="Dispensar notificação"
              >
                <X size={15} />
              </button>
            )}
          </div>
        );
      })}
    </aside>
  );
}
