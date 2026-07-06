import React from 'react';

// Skeleton para gráficos
export const ChartSkeleton = () => (
    <div className="animate-pulse h-96 bg-gray-100 dark:bg-gray-800 rounded-lg p-6">
        <div className="h-full flex flex-col">
            {/* Título */}
            <div className="h-6 bg-gray-300 dark:bg-gray-700 rounded w-1/3 mb-4"></div>

            {/* Área del gráfico */}
            <div className="flex-1 flex items-end justify-between gap-2">
                {[...Array(12)].map((_, i) => (
                    <div
                        key={i}
                        className="bg-gray-300 dark:bg-gray-700 rounded-t"
                        style={{
                            height: `${Math.random() * 60 + 40}%`,
                            width: `${100 / 12}%`
                        }}
                    ></div>
                ))}
            </div>

            {/* Eje X */}
            <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-full mt-2"></div>
        </div>
    </div>
);

// Skeleton para tarjetas de datos
export const CardSkeleton = () => (
    <div className="animate-pulse bg-white dark:bg-gray-800 rounded-lg p-6">
        <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/2 mb-3"></div>
        <div className="h-8 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-300 dark:bg-gray-700 rounded w-1/3"></div>
    </div>
);

// Skeleton para tablas
export const TableSkeleton = ({ rows = 5, cols = 4 }) => (
    <div className="animate-pulse">
        {/* Header */}
        <div className="flex gap-4 mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
            {[...Array(cols)].map((_, i) => (
                <div
                    key={`header-${i}`}
                    className="h-4 bg-gray-300 dark:bg-gray-700 rounded flex-1"
                ></div>
            ))}
        </div>

        {/* Rows */}
        {[...Array(rows)].map((_, rowIndex) => (
            <div key={`row-${rowIndex}`} className="flex gap-4 mb-2">
                {[...Array(cols)].map((_, colIndex) => (
                    <div
                        key={`cell-${rowIndex}-${colIndex}`}
                        className="h-6 bg-gray-200 dark:bg-gray-800 rounded flex-1"
                    ></div>
                ))}
            </div>
        ))}
    </div>
);

// Skeleton para lista
export const ListSkeleton = ({ items = 3 }) => (
    <div className="animate-pulse space-y-3">
        {[...Array(items)].map((_, i) => (
            <div key={i} className="flex items-center gap-3">
                <div className="h-10 w-10 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
                <div className="flex-1">
                    <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded w-1/2"></div>
                </div>
            </div>
        ))}
    </div>
);

// Skeleton genérico
export const Skeleton = ({ className = '', width = '100%', height = '1rem' }) => (
    <div
        className={`animate-pulse bg-gray-300 dark:bg-gray-700 rounded ${className}`}
        style={{ width, height }}
    ></div>
);

export default {
    Chart: ChartSkeleton,
    Card: CardSkeleton,
    Table: TableSkeleton,
    List: ListSkeleton,
    Generic: Skeleton
};
