import React from 'react';
import { getIconClass } from '../../utils/weatherUtils';

const DailyForecast = ({ data }) => {
    const gridColsClass = data.length <= 4
        ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-4"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7";

    return (
        <div className={`grid ${gridColsClass} gap-4`}>
            {data.map((day, index) => (
                <div key={index} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center shadow-sm hover:-translate-y-1 hover:shadow-lg transition-all border border-gray-100 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 flex flex-col h-full group">
                    <div className="mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                        <div className="font-bold text-gray-700 dark:text-gray-200 text-lg mb-1">{day.day}</div>
                        <div className="text-gray-500 dark:text-gray-400 text-sm">{day.date}</div>
                    </div>

                    <div className="my-4 transform group-hover:scale-110 transition-transform duration-300">
                        <i className={`${getIconClass(day.icon)} text-4xl text-blue-500 dark:text-blue-400`}></i>
                    </div>

                    <div className="my-3 flex justify-center items-center gap-3">
                        <span className="font-bold text-red-500 text-xl">{day.high}°</span>
                        <span className="text-blue-500 text-xl">{day.low}°</span>
                    </div>

                    <div className="text-sm font-medium text-gray-600 dark:text-gray-300 mb-4 h-10 flex items-center justify-center">
                        {day.condition}
                    </div>

                    <div className="flex justify-around text-xs text-gray-500 dark:text-gray-400 mt-auto pt-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col items-center gap-1">
                            <i className="wi wi-umbrella text-blue-400 text-sm"></i>
                            <span>{day.pop}%</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <i className="wi wi-wind text-gray-400 text-sm"></i>
                            <span>{day.wind} km/h</span>
                        </div>
                        {day.rain > 0 && (
                            <div className="flex flex-col items-center gap-1">
                                <i className="wi wi-raindrop text-blue-500 text-sm"></i>
                                <span>{day.rain}mm</span>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default DailyForecast;
