import React from 'react';
import './ToastNotifications.css';

interface Toast {
  id: string;
  type: 'like' | 'comment' | 'post' | 'subscribe' | 'info' | 'success' | 'error';
  message: string;
  username?: string;
  avatar?: string;
}

interface ToastNotificationsProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

const ToastNotifications: React.FC<ToastNotificationsProps> = ({ toasts, onRemove }) => {
  const getIcon = (type: Toast['type']) => {
    switch (type) {
      case 'like':
        return '❤️';
      case 'comment':
        return '💬';
      case 'post':
        return '📹';
      case 'subscribe':
        return '🔔';
      case 'success':
        return '✅';
      case 'error':
        return '❌';
      default:
        return 'ℹ️';
    }
  };

  const getColor = (type: Toast['type']) => {
    switch (type) {
      case 'like':
        return '#ff6b6b';
      case 'comment':
        return '#4ecdc4';
      case 'post':
        return '#007bff';
      case 'subscribe':
        return '#ffd93d';
      case 'success':
        return '#6bcf7f';
      case 'error':
        return '#ff6b6b';
      default:
        return '#007bff';
    }
  };

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast-notification"
          style={{ '--toast-color': getColor(toast.type) } as React.CSSProperties}
        >
          <div className="toast-icon">{getIcon(toast.type)}</div>
          <div className="toast-content">
            {toast.username && (
              <div className="toast-user">
                {toast.avatar && (
                  <img src={toast.avatar} alt={toast.username} className="toast-avatar" />
                )}
                <span className="toast-username">{toast.username}</span>
              </div>
            )}
            <div className="toast-message">{toast.message}</div>
          </div>
          <button
            className="toast-close"
            onClick={() => onRemove(toast.id)}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastNotifications;
