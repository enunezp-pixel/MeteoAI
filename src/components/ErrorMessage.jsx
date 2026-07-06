import React from 'react';
import { AlertCircle, AlertTriangle, Info, CheckCircle } from 'lucide-react';

const ErrorMessage = ({
    message,
    onRetry,
    variant = 'error',
    showDetails = false,
    details = null
}) => {
    const config = {
        error: {
            icon: AlertCircle,
            bgColor: 'bg-red-50 dark:bg-red-900/20',
            borderColor: 'border-red-200 dark:border-red-800',
            iconColor: 'text-red-600 dark:text-red-400',
            textColor: 'text-red-900 dark:text-red-100',
            buttonColor: 'bg-red-600 hover:bg-red-700'
        },
        warning: {
            icon: AlertTriangle,
            bgColor: 'bg-amber-50 dark:bg-amber-900/20',
            borderColor: 'border-amber-200 dark:border-amber-800',
            iconColor: 'text-amber-600 dark:text-amber-400',
            textColor: 'text-amber-900 dark:text-amber-100',
            buttonColor: 'bg-amber-600 hover:bg-amber-700'
        },
        info: {
            icon: Info,
            bgColor: 'bg-blue-50 dark:bg-blue-900/20',
            borderColor: 'border-blue-200 dark:border-blue-800',
            iconColor: 'text-blue-600 dark:text-blue-400',
            textColor: 'text-blue-900 dark:text-blue-100',
            buttonColor: 'bg-blue-600 hover:bg-blue-700'
        },
        success: {
            icon: CheckCircle,
            bgColor: 'bg-green-50 dark:bg-green-900/20',
            borderColor: 'border-green-200 dark:border-green-800',
            iconColor: 'text-green-600 dark:text-green-400',
            textColor: 'text-green-900 dark:text-green-100',
            buttonColor: 'bg-green-600 hover:bg-green-700'
        }
    };

    const style = config[variant] || config.error;
    const Icon = style.icon;

    return (
        <div className={`rounded-lg border p-4 ${style.bgColor} ${style.borderColor}`}>
            <div className="flex items-start">
                <Icon className={`h-5 w-5 mt-0.5 mr-3 flex-shrink-0 ${style.iconColor}`} />
                <div className="flex-1">
                    <p className={`text-sm font-medium ${style.textColor}`}>
                        {message}
                    </p>

                    {showDetails && details && (
                        <details className="mt-2">
                            <summary className="cursor-pointer text-xs opacity-75">
                                Ver detalles
                            </summary>
                            <pre className="mt-2 text-xs opacity-75 overflow-auto">
                                {details}
                            </pre>
                        </details>
                    )}

                    {onRetry && (
                        <button
                            onClick={onRetry}
                            className={`mt-3 px-3 py-1.5 ${style.buttonColor} text-white text-sm font-medium rounded transition-colors`}
                        >
                            Reintentar
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ErrorMessage;
