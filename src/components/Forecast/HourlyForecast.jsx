import React from 'react';
import { getIconClass } from '../../utils/weatherUtils';

const HourlyForecast = ({ data }) => {
    return (
        <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-max px-2">
                {data.map((hour, index) => (
                    <div key={index} className="flex flex-col items-center min-w-[100px] p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
                        <span className="text-sm font-bold text-gray-600 dark:text-gray-300 mb-2">{hour.time}</span>
                        <i className={`${getIconClass(hour.icon)} text-3xl text-blue-500 dark:text-blue-400 my-3`}></i>
                        <span className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">{hour.temp}°</span>

                        <div className="flex flex-col gap-1 text-xs text-gray-500 dark:text-gray-400 w-full">
                            <div className="flex items-center justify-between w-full px-2" title="Lluvia">
                                <i className="wi wi-raindrop text-blue-400"></i>
                                <span>{hour.rain}mm</span>
                            </div>
                            <div className="flex items-center justify-between w-full px-2" title="Viento">
                                <i className="wi wi-strong-wind text-gray-400"></i>
                                <span>{hour.wind}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default HourlyForecast;
