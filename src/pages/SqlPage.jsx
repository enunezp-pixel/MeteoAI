import React, { useState } from 'react';
import { Play, AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function SqlPage() {
    const { t } = useTranslation();
    const [query, setQuery] = useState('SELECT * FROM meteo ORDER BY dateTime DESC LIMIT 10');
    const [results, setResults] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const executeQuery = async () => {
        const qTrim = query.trim().toLowerCase();
        if (!qTrim.startsWith('select') && !qTrim.startsWith('pragma')) {
            setError("Solo se permiten consultas SELECT o PRAGMA.");
            return;
        }

        setLoading(true);
        setError(null);
        setResults(null);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        try {
            const response = await fetch('/api/sql', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ query }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            let data;
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await response.json();
            } else {
                const text = await response.text();
                throw new Error(`Server Error: ${response.status} ${response.statusText}. Response: ${text.substring(0, 100)}`);
            }

            if (!response.ok) {
                throw new Error(data.error || t('historyPage.errorLoadingComparison', { error: 'Error executing query' }));
            }

            setResults(data);
        } catch (err) {
            console.error('SQL Query error:', err);
            if (err.name === 'AbortError') {
                setError(t('sqlPage.timeout'));
            } else {
                setError(err.message);
            }
        } finally {
            setLoading(false);
            clearTimeout(timeoutId);
        }
    };

    const suggestions = [
        { label: t('sqlPage.suggestions.last10'), sql: 'SELECT datetime(dateTime, "unixepoch", "localtime"), * FROM meteo ORDER BY dateTime DESC LIMIT 10' },
        { label: t('sqlPage.suggestions.tempToday'), sql: 'SELECT dateTime, tempExt FROM meteo WHERE dateTime > (strftime("%s", "now", "start of day")) ORDER BY dateTime DESC' },
        { label: t('sqlPage.suggestions.monthlySummary'), sql: 'SELECT strftime("%Y-%m", datetime(dateTime, "unixepoch")) as month, AVG(tempExt), SUM(lluvia) FROM meteo GROUP BY month' },
        { label: t('sqlPage.suggestions.tableStructure'), sql: 'PRAGMA table_info(meteo)' }
    ];

    const MAX_ROWS = 200;

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">


                <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 mb-6 border border-gray-100 dark:border-gray-700">
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                        {t('sqlPage.suggestions.tableStructure')}
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-2 text-xs">
                        {Object.entries(t('sqlPage.columnLegend', { returnObjects: true })).map(([key, label]) => (
                            <div key={key} className="flex items-baseline gap-2">
                                <span className="font-mono font-semibold text-blue-600 dark:text-blue-400">{key}</span>
                                <span className="text-gray-600 dark:text-gray-400 truncate" title={label}>→ {label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mb-4">
                    <div className="flex flex-wrap gap-2 mb-3">
                        {suggestions.map((s, idx) => (
                            <button
                                key={idx}
                                onClick={() => setQuery(s.sql)}
                                className="btn-ghost"
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                    <textarea
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full h-48 p-4 font-mono text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800 dark:text-gray-200"
                        placeholder={t('sqlPage.placeholder')}
                    />
                </div>

                <div className="flex justify-end">
                    <button
                        onClick={executeQuery}
                        disabled={loading}
                        className={`btn-primary ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        <Play size={18} />
                        {loading ? t('sqlPage.executing') : t('sqlPage.execute')}
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-300">
                    <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle size={18} />
                        <strong className="font-bold">{t('sqlPage.errorInQuery')}</strong>
                    </div>
                    <p className="font-mono text-sm break-words whitespace-pre-wrap">{error}</p>
                </div>
            )}

            {results && (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
                    <div className="flex justify-between items-center mb-4 text-gray-800 dark:text-gray-100 ">
                        <h3 className="text-lg font-semibold">
                            {t('sqlPage.results')} {results.total !== undefined && <span className="text-sm font-normal text-gray-500">({results.total} {t('sqlPage.rows')})</span>}
                        </h3>
                        {results.results?.length > MAX_ROWS && (
                            <span className="text-xs text-orange-500 font-medium">
                                {t('sqlPage.showingFirstRows', { max: MAX_ROWS })}
                            </span>
                        )}
                        <span className="text-xs text-gray-400 italic">
                            (Autolimitado a 1000 filas por seguridad / Máximo 5000)
                        </span>
                    </div>

                    {/* Table View Check logic */}
                    {(results.results && results.columns && Array.isArray(results.results) && Array.isArray(results.columns)) ? (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-900">
                                    <tr>
                                        {results.columns.map((key) => (
                                            <th
                                                key={key}
                                                scope="col"
                                                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                                            >
                                                {key}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {results.results.slice(0, MAX_ROWS).map((row, i) => (
                                        <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            {row.map((val, j) => (
                                                <td key={j} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 font-mono">
                                                    {val === null ? <span className="text-gray-300 italic">null</span> : String(val)}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (results.results && Array.isArray(results.results) && results.results.length === 0) ? (
                        <p className="text-gray-500 dark:text-gray-400 italic">{t('sqlPage.noResults')}</p>
                    ) : (
                        // Handle non-array results (like rows_affected) or fallback
                        <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg border border-gray-100 dark:border-gray-700">
                            {results.rows_affected !== undefined ? (
                                <p className="text-green-600 dark:text-green-400 font-medium">
                                    {t('sqlPage.rowsAffected', { count: results.rows_affected })}
                                </p>
                            ) : (
                                <pre className="text-sm text-gray-700 dark:text-gray-300 overflow-auto">
                                    {JSON.stringify(results, null, 2)}
                                </pre>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
