// src/components/WeatherIcon.jsx
import React from 'react';
import {
    Sun,
    Cloud,
    CloudRain,
    CloudSnow,
    CloudDrizzle,
    Cloudy,
    Wind,
    Eye
} from 'lucide-react';

const WeatherIcon = ({ condition, size = 48, className = '' }) => {
    const iconProps = {
        size: size,
        className: className
    };

    const conditions = {
        clear: <Sun {...iconProps} color="#fbbf24" />,
        sunny: <Sun {...iconProps} color="#fbbf24" />,
        cloudy: <Cloud {...iconProps} color="#9ca3af" />,
        overcast: <Cloudy {...iconProps} color="#6b7280" />,
        rain: <CloudRain {...iconProps} color="#3b82f6" />,
        shower: <CloudDrizzle {...iconProps} color="#60a5fa" />,
        snow: <CloudSnow {...iconProps} color="#dbeafe" />,
        windy: <Wind {...iconProps} color="#a5b4fc" />,
        fog: <Eye {...iconProps} color="#d1d5db" />,
        default: <Cloud {...iconProps} color="#9ca3af" />
    };

    return conditions[condition] || conditions.default;
};

export default WeatherIcon;
