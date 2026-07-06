import React from 'react';
import { Search } from "lucide-react";
import { useTranslation } from 'react-i18next';

export const HistoryControls = ({ month, setMonth, year, setYear, onSearch, months, years }) => {
    const { t } = useTranslation();
    return (
        <div className="flex gap-4 items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-lg">
            <select
                value={month}
                onChange={(e) => setMonth(Number(e.target.value))}
                className="bg-transparent text-gray-700 dark:text-gray-200 font-medium focus:outline-none cursor-pointer"
            >
                {months.map(m => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                ))}
            </select>
            <span className="text-gray-400">/</span>
            <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                className="bg-transparent text-gray-700 dark:text-gray-200 font-medium focus:outline-none cursor-pointer"
            >
                {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                ))}
            </select>
            <button
                onClick={onSearch}
                className="ml-2 bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-md transition-colors"
                title={t('header.settings')} // Using settings for now or generic consult if I add it
            >
                <Search size={20} />
            </button>
        </div>
    );
};
