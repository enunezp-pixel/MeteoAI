import React, { useState } from "react";
import { Calendar, Loader2, AlertTriangle } from "lucide-react";
import ComparisonTable from "./History/ComparisonTable";
import AnnualTable from "./History/AnnualTable";
import MonthlyView from "./History/MonthlyView";
import { HistoryControls } from "./History/HistoryControls";
import { useMonthlyHistory, useComparisonData, useAnnualData } from "../hooks/useHistoryData";
import { useTranslation } from 'react-i18next';

export default function History({ monthData }) {
    const { t } = useTranslation();
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    const [month, setMonth] = useState(currentMonth);
    const [year, setYear] = useState(currentYear);
    const [activeTab, setActiveTab] = useState("resumen");

    const tabs = [
        { id: "resumen", label: t('historyPage.tabs.monthlySummary') },
        { id: "comparacion", label: t('historyPage.tabs.comparison') },
        { id: "anual", label: t('historyPage.tabs.annualSummary') }
    ];

    const monthNames = t('charts.months', { returnObjects: true });
    const months = Array.isArray(monthNames)
        ? monthNames.map((label, index) => ({
            value: index + 1,
            label: label
        }))
        : [];

    // Hooks
    const monthlyHistory = useMonthlyHistory(year, month);
    const comparisonHistory = useComparisonData(activeTab);
    const annualHistory = useAnnualData(activeTab);

    // Calculate year range dynamically from available data
    // Use annualHistory data to find the earliest year, or fall back to a default
    const startYear = React.useMemo(() => {
        if (annualHistory.data && annualHistory.data.length > 0) {
            // Find the minimum year from annual data
            const years = annualHistory.data.map(record => record.year);
            return Math.min(...years);
        }
        // Fallback if no data loaded yet
        return 2010;
    }, [annualHistory.data]);

    const years = Array.from(
        { length: currentYear - startYear + 1 },
        (_, i) => currentYear - i
    );

    return (
        <div className="w-full max-w-7xl mx-auto px-4 py-8 animate-fadeDown">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-6 mb-8">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <Calendar className="text-blue-500" />
                        {t('historyPage.title')}
                    </h2>

                    {activeTab === 'resumen' && (
                        <HistoryControls
                            month={month}
                            setMonth={setMonth}
                            year={year}
                            setYear={setYear}
                            onSearch={monthlyHistory.refetch}
                            months={months}
                            years={years}
                        />
                    )}
                </div>

                {/* Tabs Navigation */}
                <div className="flex border-b border-gray-200 dark:border-gray-700 mb-6 space-x-1">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 font-medium text-sm transition-colors border-b-2 ${activeTab === tab.id
                                ? "border-blue-500 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10 rounded-t-lg"
                                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-t-lg"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* TAB 1: RESUMEN MENSUAL */}
                {activeTab === "resumen" && (
                    <MonthlyView
                        data={monthlyHistory.data}
                        summary={monthlyHistory.summary}
                        loading={monthlyHistory.loading}
                        error={monthlyHistory.error}
                        monthData={monthData}
                        currentMonth={currentMonth}
                        currentYear={currentYear}
                        selectedMonth={month}
                        selectedYear={year}
                    />
                )}

                {/* TAB 2: COMPARACIÓN */}
                {activeTab === "comparacion" && (
                    <div className="animate-fadeIn space-y-8">
                        {comparisonHistory.error && (
                            <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-4">
                                <div className="flex items-center">
                                    <AlertTriangle className="text-red-500 mr-2" size={24} />
                                    <p className="text-red-700 dark:text-red-300">
                                        {t('historyPage.errorLoadingComparison', { error: comparisonHistory.error })}
                                    </p>
                                </div>
                            </div>
                        )}

                        {comparisonHistory.loading ? (
                            <div className="flex justify-center py-20">
                                <Loader2 className="animate-spin text-blue-500" size={48} />
                            </div>
                        ) : (
                            months.map(m => (
                                <ComparisonTable
                                    key={m.value}
                                    data={comparisonHistory.data?.[m.value]}
                                    title={m.label}
                                    month={m.value}
                                />
                            ))
                        )}
                        {!comparisonHistory.loading && comparisonHistory.data && Object.keys(comparisonHistory.data).length > 0 &&
                            Object.values(comparisonHistory.data).every(arr => !arr || arr.length === 0) && (
                                <div className="text-center py-12 text-gray-500">
                                    {t('historyPage.noHistoricalData')}
                                </div>
                            )}
                    </div>
                )}

                {/* TAB 3: RESUMEN ANUAL */}
                {activeTab === "anual" && (
                    <div className="animate-fadeIn space-y-8">
                        {annualHistory.error && (
                            <div className="bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 p-4 mb-4">
                                <p className="text-red-700 dark:text-red-300">Error: {annualHistory.error}</p>
                            </div>
                        )}
                        {annualHistory.loading ? (
                            <div className="flex justify-center py-20">
                                <Loader2 className="animate-spin text-blue-500" size={48} />
                            </div>
                        ) : (
                            <AnnualTable data={annualHistory.data} />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
