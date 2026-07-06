import { useState } from "react";
import { useMonthlyHistory, useComparisonData, useAnnualData } from "./useHistoryData";

export function useHistory() {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    const [month, setMonth] = useState(currentMonth);
    const [year, setYear] = useState(currentYear);
    const [activeTab, setActiveTab] = useState("resumen");

    const monthlyHistory = useMonthlyHistory(year, month);
    const comparisonHistory = useComparisonData(activeTab);
    const annualHistory = useAnnualData(activeTab);

    return {
        state: {
            month,
            year,
            activeTab,
            currentMonth,
            currentYear
        },
        actions: {
            setMonth,
            setYear,
            setActiveTab,
            refetchMonthly: monthlyHistory.refetch
        },
        data: {
            monthly: monthlyHistory,
            comparison: comparisonHistory,
            annual: annualHistory
        }
    };
}
