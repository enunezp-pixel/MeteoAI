import React from 'react';
import CurrentWeather from "../components/CurrentWeather";
import Forecast from "../components/Forecast";
import Charts from "../components/Charts";
import Summary from "../components/Summary";
import Records from "../components/Records";
import CondicionesActuales from "../components/CondicionesActuales";
import Windy from "../components/windy";
import WindCompass from "../components/WindCompass";
import SolyLuna from "../components/SolyLuna";
import useWeewx from "../hooks/useWeewx";
import { ChartSkeleton } from '../components/SkeletonLoader';

const Dashboard = () => {
    const { current, today, month, year, alltime, historica, e24h, loading, error, config } = useWeewx();

    if (loading) {
        return (
            <div className="space-y-6">
                <ChartSkeleton />
                <ChartSkeleton />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 p-4 rounded-lg">
                <div className="text-center">
                    <h1 className="text-xl font-bold mb-2">Error cargando datos</h1>
                    <p className="mb-4">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition"
                    >
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    return (
        <main className="space-y-8">
            {/* Layout Superior: 2 Filas x 3 Columnas */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 lg:p-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
                    {/* Fila 1 - Col 1: Temperatura */}
                    <div className="lg:col-span-1">
                        <CurrentWeather data={current} today={today} e24h={e24h} />
                    </div>

                    {/* Fila 1 - Col 2: Condiciones Actuales */}
                    <div className="lg:col-span-1">
                        <CondicionesActuales data={current} today={today} e24h={e24h} />
                    </div>

                    {/* Fila 1-2 - Col 3: Windy (ocupa 2 filas) */}
                    <div className="lg:col-span-1 lg:row-span-2">
                        <Windy config={config} />
                    </div>

                    {/* Fila 2 - Col 1: Brújula de Viento */}
                    <div className="lg:col-span-1">
                        <WindCompass data={current} />
                    </div>

                    {/* Fila 2 - Col 2: Sol y Luna */}
                    <div className="lg:col-span-1">
                        <SolyLuna current={current} config={config} />
                    </div>
                </div>
            </div>

            <div className="w-full">
                <Forecast />
            </div>

            <section id="summary-section" className="w-full">
                <Summary current={current} today={today} month={month} historica={historica} e24h={e24h} />
            </section>

            <section id="charts-section" className="w-full">
                <Charts data={{ day: e24h }} config={config} />
            </section>

            <section id="records-section" className="w-full">
                <Records today={today} month={month} year={year} alltime={alltime} />
            </section>
        </main>
    );
};

export default Dashboard;
