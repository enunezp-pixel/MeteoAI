import React, { useState, useMemo } from 'react';
import { Calendar, CloudRain, ArrowUp, ArrowDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ComparisonTable = ({ data, title, month }) => {
    const { t } = useTranslation();
    const [sortConfig, setSortConfig] = useState({ key: 'year', direction: 'desc' });
    const [metric, setMetric] = useState('temp'); // 'temp' or 'rain'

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

                // Handle null/undefined values by treating them as -Infinity so they go to bottom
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

    const monthlyAvgMean = useMemo(() => {
        if (!data || data.length === 0) return null;
        const validData = data.filter(d => d.avgTemp !== null && d.avgTemp !== undefined);
        if (validData.length === 0) return null;
        return validData.reduce((acc, curr) => acc + curr.avgTemp, 0) / validData.length;
    }, [data]);

    const monthlyRainMean = useMemo(() => {
        if (!data || data.length === 0) return null;
        const validData = data.filter(d => d.totalRain !== null && d.totalRain !== undefined);
        if (validData.length === 0) return null;
        return validData.reduce((acc, curr) => acc + curr.totalRain, 0) / validData.length;
    }, [data]);

    const getRowStyle = (row) => {
        if (!row) return {};

        if (metric === 'temp') {
            const rowAvg = row.avgTemp;
            if (rowAvg === null || rowAvg === undefined || monthlyAvgMean === null) return {};

            const diff = rowAvg - monthlyAvgMean;
            const maxDiff = 2.0; // Saturation caps at 2.0 degrees difference
            const intensity = Math.min(Math.abs(diff) / maxDiff, 1);

            // Opacity/Alpha range
            const minOpacity = 0.05;
            const maxOpacity = 0.3;
            const opacity = minOpacity + (intensity * (maxOpacity - minOpacity));

            // Use RGBA for transparency to blend with dark mode slightly better
            // Red for higher, Blue for lower
            if (diff > 0.05) { // Small threshold to avoid noise
                return { backgroundColor: `rgba(239, 68, 68, ${opacity})` }; // Tailwind red-500
            } else if (diff < -0.05) {
                return { backgroundColor: `rgba(59, 130, 246, ${opacity})` }; // Tailwind blue-500
            }
        } else {
            // Lluvia
            const rowRain = row.totalRain;
            if (rowRain === null || rowRain === undefined || monthlyRainMean === null || monthlyRainMean === 0) return {};

            const diff = rowRain - monthlyRainMean;
            // Scale intensity so that +/- 50% deviation or 30mm is max intensity
            const maxDiff = Math.max(monthlyRainMean * 0.5, 30.0);
            const intensity = Math.min(Math.abs(diff) / maxDiff, 1);

            const minOpacity = 0.05;
            const maxOpacity = 0.3;
            const opacity = minOpacity + (intensity * (maxOpacity - minOpacity));

            // Blue for wetter, Amber/Brown for drier
            if (diff > 0.5) {
                return { backgroundColor: `rgba(59, 130, 246, ${opacity})` }; // Tailwind blue-500 (wetter)
            } else if (diff < -0.5) {
                return { backgroundColor: `rgba(217, 119, 6, ${opacity})` }; // Tailwind amber-600 (drier)
            }
        }
        return {};
    };

    const requestSort = (key) => {
        let direction = 'desc'; // Default to desc for typically high numbers (year, temp)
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
            className={`px-6 py-3 font-medium ${center ? 'text-center' : 'text-left'} cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors select-none`}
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
            <div className="bg-gray-50 dark:bg-gray-700/50 px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <h3 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                    <Calendar size={18} className="text-blue-500" />
                    {title}
                </h3>
                <div className="flex items-center gap-4 text-sm font-medium text-gray-700 dark:text-gray-300">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="radio"
                            name="comparison-metric"
                            value="temp"
                            checked={metric === 'temp'}
                            onChange={() => setMetric('temp')}
                            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
                        />
                        <span>{t('summary.temperature') || 'Temperatura'}</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                            type="radio"
                            name="comparison-metric"
                            value="rain"
                            checked={metric === 'rain'}
                            onChange={() => setMetric('rain')}
                            className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
                        />
                        <span>{t('summary.rain') || 'Lluvia'}</span>
                    </label>
                </div>
            </div>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            <Th colKey="year" label={t('historyPage.comparison.table.year')} center={false} />
                            <Th colKey="avgTemp" label={t('historyPage.comparison.table.avgTemp')} />
                            <Th colKey="meanMax" label={t('historyPage.comparison.table.meanMax')} />
                            <Th colKey="meanMin" label={t('historyPage.comparison.table.meanMin')} />
                            <Th colKey="daysOverThreshold" label={`dias > ${threshold + 0.5} ºC`} />
                            <Th colKey="maxTemp" label={t('historyPage.comparison.table.maxAbs')} />
                            <Th colKey="minTemp" label={t('historyPage.comparison.table.minAbs')} />
                            <Th colKey="totalRain" label={t('historyPage.comparison.table.rain')} />
                            <Th colKey="rainDays" label={t('historyPage.comparison.table.rainDays')} />
                            <Th colKey="maxGust" label={t('historyPage.comparison.table.maxGust')} />
                            <Th colKey="avgPressure" label={t('historyPage.comparison.table.avgPressure')} />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        {sortedData.length > 0 ? (
                            sortedData.map((row) => (
                                <tr key={row.year} style={getRowStyle(row)} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors text-sm">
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
                                    {t('historyPage.comparison.table.noData')}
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
                        <div key={row.year} style={getRowStyle(row)} className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-100 dark:border-gray-700">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-lg font-bold text-gray-900 dark:text-white">{row.year}</span>
                                <span className="text-sm font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300">
                                    Avg: {row.avgTemp ? row.avgTemp.toFixed(1) + '°' : '-'}
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.comparison.table.meanMax')}:</span>
                                    <span className="font-medium text-red-400">{row.meanMax ? row.meanMax.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.comparison.table.meanMin')}:</span>
                                    <span className="font-medium text-blue-400">{row.meanMin ? row.meanMin.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.comparison.table.maxAbs')}:</span>
                                    <span className="font-bold text-red-600">{row.maxTemp ? row.maxTemp.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-500">{t('historyPage.comparison.table.minAbs')}:</span>
                                    <span className="font-bold text-blue-600">{row.minTemp ? row.minTemp.toFixed(1) + '°' : '-'}</span>
                                </div>
                                <div className="flex justify-between col-span-2 border-t border-gray-100 dark:border-gray-700 pt-2 mt-1">
                                    <span className="text-gray-500 flex items-center gap-1"><CloudRain size={12} /> {t('historyPage.comparison.table.rain')}:</span>
                                    <span className="font-medium text-blue-500">{row.totalRain ? row.totalRain.toFixed(1) : '0'} mm ({row.rainDays || 0}d)</span>
                                </div>
                                <div className="flex justify-between col-span-2">
                                    <span className="text-gray-500">{t('historyPage.comparison.table.maxGust')}:</span>
                                    <span className="font-medium text-teal-600 dark:text-teal-400">{row.maxGust ? row.maxGust.toFixed(1) + ' km/h' : '-'}</span>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="text-center py-8 text-gray-400 italic text-sm">
                        {t('historyPage.comparison.table.noData')}
                    </div>
                )}
            </div>
            {/* Summary Footer */}
            {sortedData.length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700/50 border-t border-gray-200 dark:border-gray-700">
                    <table className="w-full text-left border-collapse">
                        <tfoot className="bg-gray-100 dark:bg-gray-800 font-semibold text-gray-900 dark:text-gray-100 text-sm">
                            <tr>
                                <td className="px-6 py-3">{t('historyPage.comparison.table.mean')}</td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.avgTemp || 0), 0) / data.filter(d => d.avgTemp).length || 0).toFixed(1)}°
                                </td>
                                <td className="px-6 py-3 text-center text-red-500">
                                    {(data.reduce((acc, curr) => acc + (curr.meanMax || 0), 0) / data.filter(d => d.meanMax).length || 0).toFixed(1)}°
                                </td>
                                <td className="px-6 py-3 text-center text-blue-500">
                                    {(data.reduce((acc, curr) => acc + (curr.meanMin || 0), 0) / data.filter(d => d.meanMin).length || 0).toFixed(1)}°
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.daysOverThreshold || 0), 0) / data.length || 0).toFixed(1)}
                                </td>
                                <td className="px-6 py-3 text-center text-red-600">
                                    {(data.reduce((acc, curr) => acc + (curr.maxTemp || 0), 0) / data.filter(d => d.maxTemp).length || 0).toFixed(1)}°
                                </td>
                                <td className="px-6 py-3 text-center text-blue-600">
                                    {(data.reduce((acc, curr) => acc + (curr.minTemp || 0), 0) / data.filter(d => d.minTemp).length || 0).toFixed(1)}°
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.totalRain || 0), 0) / data.length || 0).toFixed(1)} mm
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.rainDays || 0), 0) / data.length || 0).toFixed(1)}
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.maxGust || 0), 0) / data.filter(d => d.maxGust).length || 0).toFixed(1)} km/h
                                </td>
                                <td className="px-6 py-3 text-center">
                                    {(data.reduce((acc, curr) => acc + (curr.avgPressure || 0), 0) / data.filter(d => d.avgPressure).length || 0).toFixed(1)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </div>
    );
};

export default ComparisonTable;

