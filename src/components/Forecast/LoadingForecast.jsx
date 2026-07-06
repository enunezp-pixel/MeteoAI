import React from 'react';
import { CloudSun } from 'lucide-react';

const LoadingForecast = ({ message = "Cargando pronóstico..." }) => {
    return (
        <div className="belchertown-forecast loading flex flex-col items-center justify-center p-8 text-gray-400">
            <div className="loading-spinner flex flex-col items-center gap-2">
                <CloudSun className="w-10 h-10 animate-pulse text-gray-400" />
                <p>{message}</p>
            </div>
        </div>
    );
};

export default LoadingForecast;
