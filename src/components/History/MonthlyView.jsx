import React from 'react';
import { Loader2, AlertTriangle, Thermometer, Wind, CloudRain, Sun } from "lucide-react";
import HistoryChart from "../Charts/HistoryChart";
import { useTranslation } from 'react-i18next';

const MonthlyView = ({ data, summary, loading, error, monthData, currentMonth, currentYear, selectedMonth, selectedYear }) => {
    const { t } = useTranslation();

    // Prepare data for Highcharts - MOVED TO TOP LEVEL TO FIXED HOOKS ERROR
    const highchartsData = React.useMemo(() => {
        if (!data) return [];
        return data
            .filter(day => typeof day.date === 'string' && day.date.includes('/'))
            .map(day => {
                const [d, m, y] = day.date.split('/').map(Number);
                if (isNaN(d) || isNaN(m) || isNaN(y)) return null;

                // Use UTC Noon (12:00) to avoid any midnight boundary edge cases
                const timestamp = Date.UTC(y, m - 1, d, 12, 0, 0) / 1000;
                return {
                    dateTime: timestamp,
                    temp_avg: day.tempAvg,
                    temp_max: day.tempMax,
                    temp_min: day.tempMin,
                    rain_total: day.rainTotal,
                    wind_max: day.windMax,
                    wind_dir: day.windDir,
                    radiation_max: day.radiationMax,
                    sun_hours: day.sunHours
                };
            })
            .filter(Boolean);
    }, [data]);

    if (loading) {
        return (
            <div className="flex justify-center items-center py-20">
                <Loader2 className="animate-spin text-blue-500" size={48} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-red-500 gap-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <AlertTriangle size={32} />
                <p>{error}</p>
            </div>
        );
    }

    if (data && data.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                {t('historyPage.monthlyView.noData')}
            </div>
        );
    }

    const isCurrent = selectedMonth === currentMonth && selectedYear === currentYear;
    const displaySummary = (isCurrent && monthData && monthData.data) ? monthData.data : summary;

    if (!displaySummary) return null;

    return (
        <div className="animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {/* Temperature Summary */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <Thermometer className="text-red-500" size={20} />
                        <h3 className="font-semibold text-gray-700 dark:text-gray-200">{t('historyPage.monthlyView.temperatures')}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.absoluteMax')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.temperatures?.max?.toFixed(1) || '-'}°C</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.absoluteMin')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.temperatures?.min?.toFixed(1) || '-'}°C</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.mean')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.temperatures?.avg?.toFixed(1) || '-'}°C</span>
                        </div>
                        <div className="border-t border-gray-100 dark:border-gray-700 my-2 pt-2"></div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.avgMax')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.temperatures?.mean_max?.toFixed(1) || '-'}°C</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.avgMin')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.temperatures?.mean_min?.toFixed(1) || '-'}°C</span>
                        </div>
                    </div>
                </div>

                {/* Wind Summary */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <Wind className="text-blue-500" size={20} />
                        <h3 className="font-semibold text-gray-700 dark:text-gray-200">{t('historyPage.monthlyView.wind')}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.maxGust')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.wind?.max_gust?.toFixed(1) || '-'} km/h</span>
                        </div>
                    </div>
                </div>

                {/* Rain Summary */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <CloudRain className="text-blue-400" size={20} />
                        <h3 className="font-semibold text-gray-700 dark:text-gray-200">{t('historyPage.monthlyView.rain')}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.total')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.rain?.total?.toFixed(1) || displaySummary.stats?.rain?.sum?.toFixed(1) || '-'} mm</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.maxIntensity')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.rain?.maxRate?.toFixed(1) || displaySummary.rain?.max_rate?.toFixed(1) || '-'} mm/h</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.rainDays')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.rain?.days ?? displaySummary.rain?.diasLluvia ?? 0}</span>
                        </div>
                    </div>
                </div>

                {/* Radiation Summary */}
                <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div className="flex items-center gap-2 mb-3">
                        <Sun className="text-orange-500" size={20} />
                        <h3 className="font-semibold text-gray-700 dark:text-gray-200">{t('historyPage.monthlyView.radiation')}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('historyPage.monthlyView.maxRadiation')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.radiation?.max?.toFixed(0) || '-'} W/m²</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">{t('summary.sunHours')}:</span>
                            <span className="font-medium text-gray-800 dark:text-white">{displaySummary.radiation?.hours?.toFixed(1) || '-'} h</span>
                        </div>
                    </div>
                </div>
            </div>

            {data && data.length > 0 && (
                <>
                    <div className="overflow-x-auto mb-8">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 text-sm">
                                    <th className="py-4 px-4 font-medium">{t('historyPage.monthlyView.table.day')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.tempMax')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.tempMin')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.rain')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.humidity')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.pressure')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.windMax')}</th>
                                    <th className="py-4 px-4 font-medium text-center">{t('historyPage.monthlyView.table.radMax')}</th>
                                </tr>
                            </thead>
                            <tbody className="text-gray-700 dark:text-gray-200">
                                {data.map((day, idx) => (
                                    <tr
                                        key={idx}
                                        className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                    >
                                        <td className="py-3 px-4 font-medium">{day.date.split('/')[0]}</td>
                                        <td className="py-3 px-4 text-center">
                                            <span className="text-red-500 font-medium">
                                                {day.tempMax !== -Infinity ? day.tempMax.toFixed(1) : '-'}°
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span className="text-blue-500 font-medium">
                                                {day.tempMin !== Infinity ? day.tempMin.toFixed(1) : '-'}°
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                {day.rainTotal > 0 && <CloudRain size={14} className="text-blue-400" />}
                                                <span>{typeof day.rainTotal === 'number' ? day.rainTotal.toFixed(1) : '-'} mm</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span>{typeof day.humidityMin === 'number' ? day.humidityMin.toFixed(0) : '-'}-{typeof day.humidityMax === 'number' ? day.humidityMax.toFixed(0) : '-'}%</span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <span>{typeof day.barometerAvg === 'number' ? day.barometerAvg.toFixed(1) : '-'} hPa</span>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Wind size={14} className="text-gray-400" />
                                                <span>{typeof day.windMax === 'number' ? day.windMax.toFixed(1) : '-'} km/h</span>
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Sun size={14} className="text-orange-400" />
                                                <span>{typeof day.radiationMax === 'number' ? day.radiationMax.toFixed(0) : '-'} W/m²</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Charts */}
                    <div className="mt-8 space-y-6">
                        <HistoryChart
                            title={t('historyPage.monthlyView.charts.climogram')}
                            data={highchartsData}
                            type="combined"
                        />
                        <HistoryChart
                            title={t('charts.sunshine.title')}
                            data={highchartsData}
                            type="sun"
                        />
                        <HistoryChart
                            title={t('historyPage.monthlyView.charts.windGust')}
                            data={highchartsData}
                            type="wind"
                        />
                    </div>
                </>
            )}
        </div>
    );
};

export default MonthlyView;
