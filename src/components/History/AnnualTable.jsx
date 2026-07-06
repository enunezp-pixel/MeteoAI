import React, { useState, useMemo } from 'react';
import { Calendar, CloudRain, ArrowUp, ArrowDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const AnnualTable = ({ data, month }) => {
    const { t } = useTranslation();
    const [sortConfig, setSortConfig] = useState({ key: 'year', direction: 'desc' });

    // Determine threshold based on month
    let threshold = 19.5;
    if ([6, 7, 8, 9].includes(month)) {
        threshold = 29.5;
    } else if ([4, 5, 10].includes(month)) {
        threshold = 24.5;
    }

    const sortedData = useMemo(() => {
        if (!data) return [];

        let sortableItems = [...data];
        if (sortConfig.key !== null) {
            sortableItems.sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];

                if (aValue === null || aValue === undefined) aValue = -Infinity;
                if (bValue === null || bValue === undefined) bValue = -Infinity;

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [data, sortConfig]);

    const overallAvgMean = useMemo(() => {
        if (!data || data.length === 0) return null;
        const validData = data.filter(d => d.avgTemp !== null && d.avgTemp !== undefined);
        if (validData.length === 0) return null;
        return validData.reduce((acc, curr) => acc + curr.avgTemp, 0) / validData.length;
    }, [data]);

    const getRowStyle = (rowAvg) => {
        if (rowAvg === null || rowAvg === undefined || overallAvgMean === null) return {};

        const diff = rowAvg - overallAvgMean;
        const maxDiff = 1.5; // Annual variations are usually smaller, so slightly lower maxDiff for saturation
        const intensity = Math.min(Math.abs(diff) / maxDiff, 1);

        // Opacity/Alpha range
        const minOpacity = 0.05;
        const maxOpacity = 0.3;
        const opacity = minOpacity + (intensity * (maxOpacity - minOpacity));

        // Red for higher, Blue for lower
        if (diff > 0.05) {
            return { backgroundColor: `rgba(239, 68, 68, ${opacity})` }; // Tailwind red-500
        } else if (diff < -0.05) {
            return { backgroundColor: `rgba(59, 130, 246, ${opacity})` }; // Tailwind blue-500
        }
        return {};
    };

    const requestSort = (key) => {
        let direction = 'desc';
        if (sortConfig.key === key && sortConfig.direction === 'desc') {
            direction = 'asc';
        }
        setSortConfig({ key, direction });
    };

    const getSortIcon = (name) => {
        if (sortConfig.key !== name) return null;
        return sortConfig.direction === 'asc' ? <ArrowUp size={14} className="ml-1 inline" /> : <ArrowDown size={14} className="ml-1 inline" />;
    };

    const Th = ({ colKey, label, center = true }) => (
        <th
            className={`px-4 py-3 font-medium ${center ? 'text-center' : 'text-left'} cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors select-none whitespace-nowrap`}
            onClick={() => requestSort(colKey)}
        >
            <div className={`flex items-center ${center ? 'justify-center' : 'justify-start'}`}>
                {label}
                {getSortIcon(colKey)}
            </div>
        </th>
    );

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <Calendar size={18} className="text-blue-500" />
                    {t('historyPage.annualView.title')}
                </h3>
            </div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <Th colKey="year" label={t('historyPage.annualView.table.year')} center={false} />
                            <Th colKey="avgTemp" label={t('historyPage.annualView.table.avgTemp')} />
                            <Th colKey="meanMax" label={t('historyPage.annualView.table.meanMax')} />
                            <Th colKey="meanMin" label={t('historyPage.annualView.table.meanMin')} />
                            <Th colKey="daysOverThreshold" label={`${t('summary.max')} > ${threshold + 0.5} ºC`} />
                            <Th colKey="maxTemp" label={t('historyPage.annualView.table.maxAbs')} />
                            <Th colKey="minTemp" label={t('historyPage.annualView.table.minAbs')} />
                            <Th colKey="totalRain" label={t('historyPage.annualView.table.rain')} />
                            <Th colKey="rainDays" label={t('historyPage.annualView.table.rainDays')} />
                            <Th colKey="maxGust" label={t('historyPage.annualView.table.maxGust')} />
                            <Th colKey="avgPressure" label={t('historyPage.annualView.table.avgPressure')} />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {sortedData.length > 0 ? (
                            sortedData.map((row) => (
                                <tr key={row.year} style={getRowStyle(row.avgTemp)} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors text-sm">
                                    <td className="px-6 py-3 font-medium text-gray-900 dark:text-white">{row.year}</td>
                                    <td className="px-6 py-3 text-center text-gray-600 dark:text-gray-300">
                                        {row.avgTemp ? row.avgTemp.toFixed(1) + '°' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center text-red-400 font-medium">
                                        {row.meanMax ? row.meanMax.toFixed(1) + '°' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center text-blue-400 font-medium">
                                        {row.meanMin ? row.meanMin.toFixed(1) + '°' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center text-orange-500 font-medium">
                                        {row.daysOverThreshold || 0}
                                    </td>
                                    <td className="px-6 py-3 text-center text-red-600 font-bold">
                                        {row.maxTemp ? row.maxTemp.toFixed(1) + '°' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center text-blue-600 font-bold">
                                        {row.minTemp ? row.minTemp.toFixed(1) + '°' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center">
                                        <div className="flex items-center justify-center gap-1 text-blue-600 dark:text-blue-400">
                                            {row.totalRain > 0 && <CloudRain size={14} />}
                                            {row.totalRain ? row.totalRain.toFixed(1) : '0'} mm
                                        </div>
                                    </td>
                                    <td className="px-6 py-3 text-center text-blue-500 font-medium">
                                        {row.rainDays || 0}
                                    </td>
                                    <td className="px-6 py-3 text-center text-teal-600 dark:text-teal-400">
                                        {row.maxGust ? row.maxGust.toFixed(1) + ' km/h' : '-'}
                                    </td>
                                    <td className="px-6 py-3 text-center text-gray-500 dark:text-gray-400">
                                        {row.avgPressure ? row.avgPressure.toFixed(1) : '-'}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="11" className="px-6 py-8 text-center text-gray-400 italic text-sm">
                                    {t('historyPage.annualView.loading')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden space-y-4 p-4">
                {sortedData.length > 0 ? (
                    sortedData.map((row) => (
                        <div key={row.year} style={getRowStyle(row.avgTemp)} className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-100 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-lg font-bold text-gray-900 dark:text-white">{row.year}</span>
                                <span className="text-sm font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                    Avg: {row.avgTemp ? row.avgTemp.toFixed(1) + '°' : '-'}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.annualView.table.meanMax')}:</span>
                                    <span className="font-medium text-red-400">{row.meanMax ? row.meanMax.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.annualView.table.meanMin')}:</span>
                                    <span className="font-medium text-blue-400">{row.meanMin ? row.meanMin.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.annualView.table.maxAbs')}:</span>
                                    <span className="font-bold text-red-600">{row.maxTemp ? row.maxTemp.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.annualView.table.minAbs')}:</span>
                                    <span className="font-bold text-blue-600">{row.minTemp ? row.minTemp.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between col-span-2 border-t border-gray-100 dark:border-gray-700 pt-2 mt-1">
                                    <span className="text-gray-500 flex items-center gap-1"><CloudRain size={12} /> {t('historyPage.annualView.table.rain')}:</span>
                                    <span className="font-medium text-blue-500">{row.totalRain ? row.totalRain.toFixed(1) : '0'} mm ({row.rainDays || 0}d)</span>
                                </div>
                                <div className="flex justify-between col-span-2">
                                    <span className="text-gray-500">{t('historyPage.annualView.table.maxGust')}:</span>
                                    <span className="font-medium text-teal-600 dark:text-teal-400">{row.maxGust ? row.maxGust.toFixed(1) + ' km/h' : '-'}</span>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-8 text-gray-400 italic text-sm">
                        {t('historyPage.annualView.loading')}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AnnualTable;
