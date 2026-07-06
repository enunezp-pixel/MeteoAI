import React from 'react';
import { useTranslation } from 'react-i18next';

export const ChartControls = ({ activeTab, setActiveTab }) => {
    const { t } = useTranslation();

    const tabs = [
        { id: 'day', label: t('charts.periods.24h') },
        { id: 'week', label: t('charts.periods.week') },
        { id: 'month', label: t('charts.periods.month') },
        { id: 'year', label: t('charts.periods.year') },
        { id: 'all', label: t('charts.periods.all') }
    ];

    return (
        <div className="flex justify-center gap-3 bg-gray-100/50 dark:bg-gray-800/50 p-2 rounded-2xl backdrop-blur-sm">
            {tabs.map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-1.5 px-4 text-sm font-semibold rounded-xl transition-all duration-300 ${activeTab === tab.id
                        ? 'bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg hover:shadow-xl'
                        : 'bg-gray-800 dark:bg-gray-700 text-gray-200 dark:text-gray-200 border-2 border-gray-600 dark:border-gray-500 hover:border-blue-500 hover:bg-gray-700 dark:hover:bg-gray-600 shadow-sm'
                        }`}
                >
                    {tab.label}
                </button>
            ))}
        </div>
    );
};
