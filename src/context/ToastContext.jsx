import React from 'react';
import { Toaster } from 'react-hot-toast';

// Configuración global para react-hot-toast
export const ToastProvider = ({ children }) => {
    return (
        <>
            {children}
            <Toaster
                position="top-right"
                reverseOrder={false}
                gutter={8}
                toastOptions={{
                    // Opciones por defecto
                    duration: 4000,
                    style: {
                        background: 'var(--toast-bg)',
                        color: 'var(--toast-text)',
                        border: '1px solid var(--toast-border)',
                    },
                    // Success
                    success: {
                        duration: 3000,
                        iconTheme: {
                            primary: '#10b981',
                            secondary: '#fff',
                        },
                        style: {
                            background: '#ecfdf5',
                            color: '#065f46',
                            border: '1px solid #a7f3d0',
                        },
                    },
                    // Error
                    error: {
                        duration: 5000,
                        iconTheme: {
                            primary: '#ef4444',
                            secondary: '#fff',
                        },
                        style: {
                            background: '#fef2f2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                        },
                    },
                    // Loading
                    loading: {
                        duration: Infinity,
                        iconTheme: {
                            primary: '#3b82f6',
                            secondary: '#fff',
                        },
                    },
                }}
            />
        </>
    );
};

// Estilos CSS para dark mode (debe añadirse al index.css o un archivo global)
// :root {
//   --toast-bg: #fff;
//   --toast-text: #000;
//   --toast-border: #e5e7eb;
// }
// 
// .dark {
//   --toast-bg: #1f2937;
//   --toast-text: #f3f4f6;
//   --toast-border: #374151;
// }

export default ToastProvider;
