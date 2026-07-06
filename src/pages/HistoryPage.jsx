import React from 'react';
import History from "../components/History";
import useWeewx from "../hooks/useWeewx";
import { ChartSkeleton } from '../components/SkeletonLoader';

const HistoryPage = () => {
    const { month, loading, error } = useWeewx();

    if (loading) {
        return (
            <div className="space-y-6">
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
                </div>
            </div>
        );
    }

    return (
        <div className="w-full">
            <History monthData={month} />
        </div>
    );
};

export default HistoryPage;
