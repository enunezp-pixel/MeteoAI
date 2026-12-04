export default function Windy({ config }) {
    const lat = config?.latitude || 42.8002;
    const lon = config?.longitude || -8.63527;

    return (
        <div className="w-full h-full flex flex-col">
            <div className="w-full grow rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
                <iframe
                    width="100%"
                    height="100%"
                    src={`https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&detailLat=${lat}&detailLon=${lon}&width=650&height=450&zoom=8&level=surface&overlay=wind&product=ecmwf&menu=&message=&marker=true&calendar=now&pressure=&type=map&location=coordinates&detail=&metricWind=default&metricTemp=default&radarRange=-1`}
                    frameBorder="0"
                    className="w-full h-full min-h-[400px]"
                    title="Mapa Windy con ubicación de la estación"
                ></iframe>
            </div>
        </div>
    );
}
