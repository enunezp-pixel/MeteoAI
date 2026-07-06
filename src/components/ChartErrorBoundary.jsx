import React from 'react';
import { AlertTriangle } from 'lucide-react';

class ChartErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Chart error:', error, errorInfo);
    }

    handleRetry = () => {
        this.setState({ hasError: false });
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex items-center justify-center p-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg h-96">
                    <div className="text-center">
                        <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-3" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                            Error al cargar el gráfico
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            No se pudo mostrar este gráfico correctamente
                        </p>
                        <button
                            onClick={this.handleRetry}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
                        >
                            Reintentar
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ChartErrorBoundary;
