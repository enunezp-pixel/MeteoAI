import React, { useState, useEffect } from 'react';
import { useMqttData } from '../services/Mqtt';

// Función de utilidad para formatear números
function safeNum(v, decimals = 1) {
    const n = Number(v);
    if (Number.isFinite(n)) return n.toFixed(decimals);
    return '--';
}

export default function WindCompass({ data }) {
    const { mqttData } = useMqttData();
    const currentData = data?.current || data;

    const [Velocidad, setVelocidad] = useState(null);
    const [Rafaga, setRafaga] = useState(null);
    const [WindDir, setWindDir] = useState(null);

    useEffect(() => {
        if (currentData !== undefined) {
            // Priority to _kph fields if they exist in response, otherwise raw m/s * 3.6
            const speed = currentData.velViento_kph ?? (currentData.velViento != null ? currentData.velViento * 3.6 : null);
            const gust = currentData.Rafaga_kph ?? (currentData.Rafaga != null ? currentData.Rafaga * 3.6 : null);

            if (speed != null) {
                setVelocidad(Number(speed).toFixed(1));
            } else {
                setVelocidad(null);
            }
            if (gust != null) {
                setRafaga(Number(gust).toFixed(1));
            } else {
                setRafaga(null);
            }
            if (currentData.dirViento != null) {
                setWindDir(Number(currentData.dirViento).toFixed(0));
            } else {
                setWindDir(null);
            }
        } else {
            setVelocidad(null);
            setRafaga(null);
            setWindDir(null);
        }
    }, [currentData]);

    useEffect(() => {
        if (mqttData) {
            const nVelocidad = mqttData['windSpeed_kph'] !== undefined ? parseFloat(mqttData['windSpeed_kph']) : NaN;
            const nRafaga = mqttData['windGust_kph'] !== undefined ? parseFloat(mqttData['windGust_kph']) : NaN;
            const nWindDir = mqttData['windDir'] !== undefined ? parseFloat(mqttData['windDir']) : NaN;

            if (!isNaN(nVelocidad)) {
                setVelocidad(nVelocidad.toFixed(0));
            } else {
                setVelocidad(null);
            }
            if (!isNaN(nRafaga)) {
                setRafaga(nRafaga.toFixed(0));
            } else {
                setRafaga(null);
            }
            if (!isNaN(nWindDir)) {
                setWindDir(nWindDir.toFixed(0));
            } else {
                setWindDir(null);
            }
        }
    }, [mqttData]);

    if (!data) return <div className="current-weather-card loading">Cargando...</div>;

    return (
        <div className="w-full flex flex-col gap-6 items-center">
            {/* Brújula de Viento */}
            <div className="relative flex items-center justify-center">
                <div className="w-64 h-64 flex-none border-4 border-gray-100 dark:border-gray-700 rounded-full relative bg-gradient-to-br from-gray-50 to-gray-200 dark:from-gray-700 dark:to-gray-800 shadow-xl">
                    <div className="absolute inset-2 rounded-full bg-white dark:bg-gray-800 shadow-inner flex items-center justify-center">
                        <div className="absolute w-full h-full font-bold">
                            {/* Puntos Cardinales */}
                            <div className="absolute text-sm text-gray-700 dark:text-gray-300 top-3 left-1/2 -translate-x-1/2 text-red-500 dark:text-red-400 text-lg">N</div>
                            <div className="absolute text-sm text-gray-700 dark:text-gray-300 right-3 top-1/2 -translate-y-1/2">E</div>
                            <div className="absolute text-sm text-gray-700 dark:text-gray-300 bottom-3 left-1/2 -translate-x-1/2">S</div>
                            <div className="absolute text-sm text-gray-700 dark:text-gray-300 left-3 top-1/2 -translate-y-1/2">W</div>
                        </div>

                        {/* Panel Central Velocidad */}
                        <div className="z-20 flex flex-col items-center justify-center text-center">
                            <div className="flex gap-4">
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Viento</span>
                                    <span className="text-2xl font-black text-gray-800 dark:text-white">
                                        {safeNum(Velocidad, 0)}
                                    </span>
                                    <span className="text-[10px] text-gray-400">km/h</span>
                                </div>
                                <div className="w-px bg-gray-200 dark:bg-gray-700 h-10 self-center"></div>
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">Ráfaga</span>
                                    <span className="text-2xl font-black text-red-500 dark:text-red-400">
                                        {safeNum(Rafaga, 0)}
                                    </span>
                                    <span className="text-[10px] text-gray-400">km/h</span>
                                </div>
                            </div>
                        </div>

                        {/* Aguja Simplificada */}
                        <div
                            className="absolute top-0 left-0 w-full h-full pointer-events-none"
                            style={{ transform: `rotate(${WindDir ?? 0}deg)`, transition: 'transform 1s cubic-bezier(0.4, 0, 0.2, 1)' }}
                        >
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-4 h-4 text-red-500 dark:text-red-400">
                                <svg viewBox="0 0 24 24" fill="currentColor" className="w-full h-full filter drop-shadow-md">
                                    <path d="M12 2L2 22L12 18L22 22L12 2Z" />
                                </svg>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}
