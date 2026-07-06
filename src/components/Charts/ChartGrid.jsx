import React, { useState, useEffect } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import TempChart from "./TempChart";
import RainChart from "./RainChart";
import ETChart from "./ETChart";
import SolarChart from "./SolarChart";
import SunshineChart from "./SunshineChart";
import CloudCoverageChart from "./CloudCoverageChart";
import BarometerChart from "./BarometerChart";
import HumidityChart from "./HumChart";
import IndoorHumidityChart from "./IndoorHumidityChart";
import WindChart from "./WindChart";
import IndoorOutdoorTempChart from "./IndoorOutdoorTempChart";
import WindRoseChart from "./WindRoseChart";

// Default configuration for charts
const DEFAULT_CHARTS = [
    { id: 'temp', component: TempChart },
    { id: 'indoorOutdoor', component: IndoorOutdoorTempChart },
    { id: 'rain', component: RainChart },
    { id: 'et', component: ETChart },
    { id: 'solar', component: SolarChart },
    { id: 'sunshine', component: SunshineChart },
    { id: 'cloudCoverage', component: CloudCoverageChart },
    { id: 'barometer', component: BarometerChart },
    { id: 'humidity', component: HumidityChart },
    { id: 'indoorHumidity', component: IndoorHumidityChart },
    { id: 'wind', component: WindChart },
    { id: 'windRose', component: WindRoseChart }
];

const SortableChartItem = ({ id, component: Component, className, data, period, config }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 'auto',
        opacity: isDragging ? 0.3 : 1
    };

    // Add touch-action none to prevent scrolling while dragging on touch devices
    // Only applied to the drag handle area if we had one, but here we apply to the whole card
    const dragStyle = {
        touchAction: 'none'
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`w-full bg-white dark:bg-gray-800 rounded-xl shadow-md p-4 ${className || ''}`}
        >
            <div
                {...attributes}
                {...listeners}
                style={dragStyle}
                className="cursor-move h-full"
            >
                {/* We pass listeners to the wrapper, so the whole card is draggable. 
                    Alternatively, we could add a handle icon. */}
                <Component data={data} period={period} config={config} />
            </div>
        </div>
    );
};

export const ChartGrid = ({ data, period, config }) => {
    // Initialize state from localStorage or default
    const [items, setItems] = useState(() => {
        try {
            const savedOrder = localStorage.getItem('chartOrder');
            if (savedOrder) {
                const parsedOrder = JSON.parse(savedOrder);
                // Verify that all IDs in parsedOrder exist in DEFAULT_CHARTS and vice versa
                // to handle version updates (new/removed charts)
                const defaultIds = DEFAULT_CHARTS.map(c => c.id);
                // Filter out saved IDs that no longer exist
                const validSavedIds = parsedOrder.filter(id => defaultIds.includes(id));
                // Find new IDs that are not in saved order
                const newIds = defaultIds.filter(id => !validSavedIds.includes(id));

                // Return combined list: valid saved + new ones at the end
                return [...validSavedIds, ...newIds].map(id => DEFAULT_CHARTS.find(c => c.id === id));
            }
        } catch (e) {
            console.error('Error loading chart order:', e);
        }
        return DEFAULT_CHARTS;
    });

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // Require 8px movement before drag starts (prevents accidental clicks)
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            setItems((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);

                const newOrder = arrayMove(items, oldIndex, newIndex);

                // Save to localStorage
                localStorage.setItem('chartOrder', JSON.stringify(newOrder.map(item => item.id)));

                return newOrder;
            });
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={items.map(item => item.id)}
                strategy={rectSortingStrategy}
            >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                    {items.map((chart) => (
                        <SortableChartItem
                            key={chart.id}
                            id={chart.id}
                            component={chart.component}
                            className={chart.className}
                            data={data}
                            period={period}
                            config={config}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};
