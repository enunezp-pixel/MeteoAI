import React from 'react';
import { useChartData } from '../hooks/useChartData';
import { ChartControls } from './Charts/ChartControls';
import { ChartGrid } from './Charts/ChartGrid';
import { ChartSkeleton } from './SkeletonLoader';

export default function Charts({ data, config }) {
    const { activeTab, setActiveTab, currentData, hasData, loading } = useChartData(data);

    if (!data) return null;

    return (
        <div className="space-y-6">
            {/* Selector de Rango */}
            <ChartControls activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Cuadrícula de Gráficos o Loading */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4"><ChartSkeleton /></div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4"><ChartSkeleton /></div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4"><ChartSkeleton /></div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4"><ChartSkeleton /></div>
                </div>
            ) : !hasData ? (
                <div className="text-center p-12 text-gray-500 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                    No hay datos disponibles para este periodo.
                </div>
            ) : (
                <ChartGrid data={currentData} period={activeTab} config={config} />
            )}
        </div>
    );
}
