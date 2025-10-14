

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { AppData } from '../../types';
import { eachDayOfInterval, getDay, isPast, isSameDay, isBefore, isAfter } from 'date-fns';
import { TrendingUpIcon } from '../icons/Icons';
import { attendanceService } from '../../services/attendanceService';

const controlPoint = (current: {x: number, y: number}, previous: {x: number, y: number}, next: {x: number, y: number}, reverse?: boolean) => {
    const p = previous;
    const n = next;
    const smoothing = 0.25;
    const o = {
        length: Math.sqrt(Math.pow(n.x - p.x, 2) + Math.pow(n.y - p.y, 2)),
        angle: Math.atan2(n.y - p.y, n.x - p.x)
    };
    const angle = o.angle + (reverse ? Math.PI : 0);
    const length = o.length * smoothing;
    const x = current.x + Math.cos(angle) * length;
    const y = current.y + Math.sin(angle) * length;
    return [x, y];
};

const DayOfWeekRadarChart: React.FC<{ appData: Omit<AppData, 'customHolidays' | 'deletedDefaultHolidays' | 'settings'> }> = ({ appData }) => {
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const data = useMemo(() => {
        const dayStats = Array.from({ length: 6 }, () => ({ scheduled: 0, attended: 0 }));
        
        const today = new Date();
        const recordsMap = new Map(appData.attendanceRecords.map(r => [r.date.replace(/-/g, '/'), r.attendedClasses]));

        const interval = {
            start: appData.startDate,
            end: isBefore(today, appData.endDate) ? today : appData.endDate
        };

        if (isAfter(interval.start, interval.end)) return Array(6).fill(0);

        eachDayOfInterval(interval).forEach(day => {
            const dayIndex = getDay(day);
            if (dayIndex > 0 && dayIndex < 7) { // Monday to Saturday
                const dayOfWeekIndex = dayIndex - 1;
                const classesOnDay = attendanceService.getClassesForDay(day, appData.timetable);
                
                if (classesOnDay > 0) {
                    const dateString = day.toISOString().split('T')[0];
                    
                    if (recordsMap.has(dateString)) {
                        dayStats[dayOfWeekIndex].scheduled += classesOnDay;
                        dayStats[dayOfWeekIndex].attended += recordsMap.get(dateString) ?? 0;
                    } else if (isPast(day) && !isSameDay(day, today)) {
                        // Assume unlogged past days are missed
                        dayStats[dayOfWeekIndex].scheduled += classesOnDay;
                    }
                }
            }
        });

        return dayStats.map(stat => stat.scheduled > 0 ? (stat.attended / stat.scheduled) * 100 : 0);
    }, [appData]);
    
    const size = 300;
    const center = size / 2;
    const radius = size * 0.35;
    const numLevels = 4;
    
    if (data.every(d => d === 0)) {
        return (
            <div className="flex flex-col items-center justify-center h-64 bg-muted/20 rounded-lg p-4 text-center border border-dashed border-border">
                <div className="bg-primary/10 p-3 rounded-full mb-4">
                    <TrendingUpIcon className="h-8 w-8 text-primary" />
                </div>
                <h4 className="font-semibold text-lg text-foreground">Feature Coming Soon</h4>
                <p className="text-muted-foreground text-sm max-w-xs mt-1">
                    This chart will unlock to show your performance by day of the week once you've logged more attendance.
                </p>
            </div>
        );
    }
    
    const pathData = useMemo(() => {
        const points = data.map((value, i) => {
            const angle = (Math.PI / 3) * i - Math.PI / 2;
            const x = center + (radius * Math.max(0, value) / 100) * Math.cos(angle);
            const y = center + (radius * Math.max(0, value) / 100) * Math.sin(angle);
            return { x, y };
        });

        if (points.length === 0) return "";

        const path = points.reduce((acc, point, i, a) => {
            if (i === 0) {
                return `M ${point.x.toFixed(2)},${point.y.toFixed(2)}`;
            }
            const prevPoint = a[i - 1];
            const nextPoint = a[(i + 1) % a.length];
            const secondPrevPoint = a[(i - 2 + a.length) % a.length];

            const [cpsX, cpsY] = controlPoint(prevPoint, secondPrevPoint, point);
            const [cpeX, cpeY] = controlPoint(point, prevPoint, nextPoint, true);
            
            return `${acc} C ${cpsX.toFixed(2)},${cpsY.toFixed(2)} ${cpeX.toFixed(2)},${cpeY.toFixed(2)} ${point.x.toFixed(2)},${point.y.toFixed(2)}`;
        }, "");
        
        // Close the path
        const lastPoint = points[points.length - 1];
        const firstPoint = points[0];
        const secondPoint = points.length > 1 ? points[1] : points[0];
        const secondToLastPoint = points.length > 1 ? points[points.length - 2] : points[0];
        
        const [cpsX, cpsY] = controlPoint(lastPoint, secondToLastPoint, firstPoint);
        const [cpeX, cpeY] = controlPoint(firstPoint, lastPoint, secondPoint, true);
        
        return `${path} C ${cpsX.toFixed(2)},${cpsY.toFixed(2)} ${cpeX.toFixed(2)},${cpeY.toFixed(2)} ${firstPoint.x.toFixed(2)},${firstPoint.y.toFixed(2)} Z`;
    }, [data, center, radius]);

    return (
        <div className="flex items-center justify-center">
            <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-xs h-auto">
                <g>
                    {[...Array(numLevels)].map((_, levelIndex) => {
                        const levelRadius = radius * ((levelIndex + 1) / numLevels);
                        const levelPoints = dayLabels.map((_, i) => {
                            const angle = (Math.PI / 3) * i - Math.PI / 2;
                            const x = center + levelRadius * Math.cos(angle);
                            const y = center + levelRadius * Math.sin(angle);
                            return `${x.toFixed(2)},${y.toFixed(2)}`;
                        }).join(' ');
                        return (
                            <polygon
                                key={levelIndex}
                                points={levelPoints}
                                fill="none"
                                stroke="var(--border)"
                            />
                        );
                    })}
                </g>
                <g>
                    {dayLabels.map((label, i) => {
                        const angle = (Math.PI / 3) * i - Math.PI / 2;
                        const labelRadius = radius + 20;
                        const x = center + labelRadius * Math.cos(angle);
                        const y = center + labelRadius * Math.sin(angle);
                        return (
                            <g key={label}>
                                <line
                                    x1={center} y1={center}
                                    x2={center + radius * Math.cos(angle)}
                                    y2={center + radius * Math.sin(angle)}
                                    stroke="var(--border)"
                                />
                                <text
                                    x={x} y={y}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize="12"
                                    fill="var(--muted-foreground)"
                                >
                                    {label}
                                </text>
                            </g>
                        );
                    })}
                </g>
                <motion.path
                    d={pathData}
                    fill="var(--chart-1)"
                    fillOpacity="0.4"
                    stroke="var(--chart-1)"
                    strokeWidth="2"
                    initial={{ scale: 0.5, opacity: 0, transformOrigin: `${center}px ${center}px` }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                />
            </svg>
        </div>
    );
};

export default DayOfWeekRadarChart;