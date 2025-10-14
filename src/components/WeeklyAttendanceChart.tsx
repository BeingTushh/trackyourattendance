

import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import type { Timetable, AttendanceRecord } from '../types';
import {
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isWithinInterval,
} from 'date-fns';
import startOfMonth from 'date-fns/startOfMonth';
import startOfWeek from 'date-fns/startOfWeek';
import subWeeks from 'date-fns/subWeeks';
import subMonths from 'date-fns/subMonths';
import type { TooltipPayload } from './ui/ChartTooltip';
import { attendanceService } from '../services/attendanceService';

const CustomBarChartTooltip = ({ active, payload, label, view }: any) => {
    if (active && payload && payload.length) {
        const tooltipPayload: TooltipPayload[] = [];
        
        const attendedEntry = payload.find((p: any) => p.dataKey === 'attended');
        if (attendedEntry && typeof attendedEntry.value === 'number') {
            tooltipPayload.push({
                name: 'Attended',
                value: attendedEntry.value,
                color: attendedEntry.fill,
            });
        }
        
        const missedEntry = payload.find((p: any) => p.dataKey === 'missed');
        if (missedEntry && typeof missedEntry.value === 'number' && missedEntry.value > 0) {
            tooltipPayload.push({
                name: 'Missed',
                value: missedEntry.value,
                color: missedEntry.fill,
            });
        }
        
        if (tooltipPayload.length === 0 || (tooltipPayload.length === 1 && tooltipPayload[0].name === 'Attended' && tooltipPayload[0].value === 0)) {
            return null;
        }

        let finalLabel = label;
        if (view === 'daily') {
            finalLabel = format(new Date(label), 'EEE, MMM d');
        }

        return (
            <div className="p-3 bg-popover text-popover-foreground rounded-lg shadow-xl text-sm w-48 z-50">
                <p className="font-bold mb-2 text-base text-center">{finalLabel}</p>
                <div className="space-y-1.5">
                    {tooltipPayload.map((item, index) => (
                        <div key={index} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 overflow-hidden">
                                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                <span className="truncate" title={item.name}>{item.name}</span>
                            </div>
                            <span className="font-semibold shrink-0">{item.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return null;
};


interface WeeklyAttendanceChartProps {
    timetable: Timetable;
    attendanceRecords: AttendanceRecord[];
    view: 'daily' | 'weekly' | 'monthly';
    startDate: Date;
    endDate: Date;
}

const WeeklyAttendanceChart: React.FC<WeeklyAttendanceChartProps> = ({ timetable, attendanceRecords, view, startDate, endDate }) => {

    const chartData = useMemo(() => {
        const recordsMap = new Map<string, { attended: number; cancelled: number }>();
        attendanceRecords.forEach(record => {
            recordsMap.set(record.date, { attended: record.attendedClasses, cancelled: record.cancelledClasses ?? 0 });
        });
    
        if (view === 'daily') {
            const today = new Date();
            const weekStart = startOfWeek(today, { weekStartsOn: 1 });
            const days = Array.from({ length: 7 }, (_, i) => {
                const d = new Date(weekStart);
                d.setDate(weekStart.getDate() + i);
                return d;
            });
    
            return days.map(date => {
                const dateString = format(date, 'yyyy-MM-dd');
                const scheduled = attendanceService.getClassesForDay(date, timetable);
                const record = recordsMap.get(dateString);
                const attended = record?.attended ?? 0;
                const cancelled = record?.cancelled ?? 0;
                const actualScheduled = Math.max(0, scheduled - cancelled);
                
                return {
                    date: dateString,
                    attended: attended,
                    missed: Math.max(0, actualScheduled - attended),
                };
            });
        }
    
        if (view === 'weekly') {
            const today = new Date();
            return Array.from({ length: 4 }, (_, i) => {
                const targetDate = subWeeks(today, (3 - i));
                const weekStart = startOfWeek(targetDate, { weekStartsOn: 1 });
                const weekEnd = endOfWeek(targetDate, { weekStartsOn: 1 });
                const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd });
                 
                let totalScheduled = 0;
                let totalAttended = 0;
    
                weekDays.forEach(day => {
                    const dateString = format(day, 'yyyy-MM-dd');
                    const scheduled = attendanceService.getClassesForDay(day, timetable);
                    const record = recordsMap.get(dateString);
                    const attended = record?.attended ?? 0;
                    const cancelled = record?.cancelled ?? 0;
                    const actualScheduled = Math.max(0, scheduled - cancelled);
                    
                    totalScheduled += actualScheduled;
                    totalAttended += attended;
                });
                 
                let label = `${format(weekStart, 'd')}-${format(weekEnd, 'd MMM')}`;
                if ((3-i) === 0) label = 'This Week';
                if ((3-i) === 1) label = 'Last Week';
    
                return { 
                    date: label,
                    attended: totalAttended, 
                    missed: Math.max(0, totalScheduled - totalAttended)
                };
            });
        }
    
        if (view === 'monthly') {
            const today = new Date();
            const months = Array.from({ length: 6 }, (_, i) => subMonths(startOfMonth(today), (5-i)));
            
            return months.map(monthStart => {
                const monthEnd = endOfMonth(monthStart);
                const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
            
                let totalScheduled = 0;
                let totalAttended = 0;
            
                daysInMonth.forEach(day => {
                    if (isWithinInterval(day, { start: startDate, end: endDate })) {
                        const dateString = format(day, 'yyyy-MM-dd');
                        const scheduled = attendanceService.getClassesForDay(day, timetable);
                        const record = recordsMap.get(dateString);
                        const attended = record?.attended ?? 0;
                        const cancelled = record?.cancelled ?? 0;
                        const actualScheduled = Math.max(0, scheduled - cancelled);

                        totalScheduled += actualScheduled;
                        totalAttended += attended;
                    }
                });
            
                return {
                    date: format(monthStart, 'MMM yyyy'),
                    attended: totalAttended,
                    missed: Math.max(0, totalScheduled - totalAttended),
                };
            });
        }

        return [];
    }, [view, timetable, attendanceRecords, startDate, endDate]);

    const totalScheduled = chartData.reduce((sum, d) => sum + d.attended + d.missed, 0);
    
    if (totalScheduled === 0) {
        return (
            <div className="flex items-center justify-center h-48 text-muted-foreground">
                No classes scheduled for this period.
            </div>
        );
    }
    
    return (
        <ResponsiveContainer width="100%" height={250}>
            <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                barGap={12}
            >
                <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickFormatter={(value) => {
                        if (view === 'daily') {
                            return format(new Date(value), 'EEE');
                        }
                        if (view === 'monthly') {
                            return value.split(' ')[0]; // 'Jan 2024' -> 'Jan'
                        }
                        return value; // 'This Week', 'Last Week', etc.
                    }}
                />
                <YAxis
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                />
                 <Tooltip
                    cursor={false}
                    content={<CustomBarChartTooltip view={view}/>}
                    animationDuration={200}
                    animationEasing="ease-out"
                />
                <Bar dataKey="attended" stackId="a" fill="var(--chart-1)" radius={[0, 0, 8, 8]} activeBar={false} />
                <Bar dataKey="missed" stackId="a" fill="var(--muted)" radius={[8, 8, 0, 0]} activeBar={false} />
            </BarChart>
        </ResponsiveContainer>
    );
};

export default WeeklyAttendanceChart;