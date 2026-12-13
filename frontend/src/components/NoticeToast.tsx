import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import './NoticeToast.css';

export interface ToastNotice {
  kind: 'ok' | 'err';
  text: string;
}

export default function NoticeToast({
  notice,
  onClose,
}: {
  notice: ToastNotice | null;
  onClose?: () => void;
}) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!notice || !onClose) return;
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [notice, onClose]);

  if (!notice) return null;

  return (
    <div
      className={`notice-toast notice-toast-${notice.kind}`}
      role={notice.kind === 'err' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span className="notice-toast-text">{notice.text}</span>
      {onClose && (
        <button
          type="button"
          className="notice-toast-close"
          onClick={onClose}
          aria-label={t('confirm.close')}
        >
          ×
        </button>
      )}
    </div>
  );
}
