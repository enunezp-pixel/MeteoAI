import toast from 'react-hot-toast';

/**
 * Hook personalizado para mostrar notificaciones toast
 * Envuelve react-hot-toast con métodos convenientes
 */
const useToast = () => {
    const showSuccess = (message) => {
        return toast.success(message);
    };

    const showError = (message) => {
        return toast.error(message);
    };

    const showWarning = (message) => {
        return toast(message, {
            icon: '⚠️',
            style: {
                background: '#fef3c7',
                color: '#78350f',
                border: '1px solid #fde68a',
            },
        });
    };

    const showInfo = (message) => {
        return toast(message, {
            icon: 'ℹ️',
            style: {
                background: '#dbeafe',
                color: '#1e40af',
                border: '1px solid #bfdbfe',
            },
        });
    };

    const showLoading = (message) => {
        return toast.loading(message);
    };

    const dismiss = (toastId) => {
        if (toastId) {
            toast.dismiss(toastId);
        } else {
            toast.dismiss();
        }
    };

    const promise = (promiseFn, messages) => {
        return toast.promise(promiseFn, {
            loading: messages.loading || 'Cargando...',
            success: messages.success || 'Completado',
            error: messages.error || 'Error',
        });
    };

    return {
        showSuccess,
        showError,
        showWarning,
        showInfo,
        showLoading,
        dismiss,
        promise,
    };
};

export default useToast;
