import React, { useMemo } from 'react';
import type { AppData } from '../../types';
import {
    eachDayOfInterval,
    eachMonthOfInterval,
    eachWeekOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isAfter,
    isBefore,
    isPast,
    isSameDay,
    isSameMonth,
} from 'date-fns';
import startOfWeek from 'date-fns/startOfWeek';
import subWeeks from 'date-fns/subWeeks';
import { attendanceService } from '../../services/attendanceService';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '../ui/chart';

interface CancelledClassesChartProps {
  appData: Pick<AppData, 'timetable' | 'startDate' | 'endDate' | 'attendanceRecords'>;
  view: 'weekly' | 'monthly';
}

const CancelledClassesChart: React.FC<CancelledClassesChartProps> = ({ appData, view }) => {
  const { timetable, startDate, endDate, attendanceRecords } = appData;

  const recordsMap = useMemo(() => new Map(attendanceRecords.map(r => [r.date, r.cancelledClasses || 0])), [attendanceRecords]);
  
  const { chartData, chartConfig, yMax } = useMemo(() => {
    const today = new Date();
    const validEndDate = isBefore(endDate, today) ? endDate : today;
    const series: { name: string; data: ({ y: number | null; originalDate: Date })[] }[] = [];
    let xLabels: string[] = [];

    if (isBefore(validEndDate, startDate)) return { chartData: [], chartConfig: {}, yMax: 5 };

    const getCancelledClassesForDay = (day: Date): number | null => {
        if (isBefore(day, startDate) || isAfter(day, validEndDate)) return null;
        
        const scheduled = attendanceService.getClassesForDay(day, timetable);
        if (scheduled === 0) return 0;
        
        const dateString = format(day, 'yyyy-MM-dd');
        if (recordsMap.has(dateString)) {
            return recordsMap.get(dateString) || 0;
        }
        return 0;
    };
    
    if (view === 'weekly') {
        xLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        for (let i = 0; i < 3; i++) {
            const weekStartDate = startOfWeek(subWeeks(today, i), { weekStartsOn: 1 });
            if (isAfter(weekStartDate, validEndDate)) continue;

            let seriesName = `${format(weekStartDate, 'd MMM')}`;
            if (i === 0) seriesName = 'This Week';
            if (i === 1) seriesName = 'Last Week';
            if (i === 2) seriesName = '2 Weeks Ago';

            const weekData: { name: string; data: ({ y: number | null; originalDate: Date })[] } = { name: seriesName, data: [] };
            const daysInWeek = eachDayOfInterval({start: weekStartDate, end: endOfWeek(weekStartDate, {weekStartsOn: 1})}).slice(0, 6);

            daysInWeek.forEach(day => {
                const cancelled = getCancelledClassesForDay(day);
                weekData.data.push({ y: cancelled, originalDate: day });
            });
            
             if (weekData.data.some(d => d.y !== null && d.y > 0)) {
                series.push(weekData);
            }
        }
        series.reverse();
    }

    if (view === 'monthly') {
        xLabels = ['W1', 'W2', 'W3', 'W4', 'W5'];
        const monthsInInterval = eachMonthOfInterval({ start: startDate, end: validEndDate });

        monthsInInterval.slice(-3).forEach(monthStart => {
            const monthEnd = endOfMonth(monthStart);
            const weeksInMonth = eachWeekOfInterval({start: monthStart, end: monthEnd}, { weekStartsOn: 1 });
            const monthSeries: { name: string; data: ({ y: number | null; originalDate: Date })[] } = { name: format(monthStart, 'MMMM'), data: [] };

            weeksInMonth.forEach(weekStartInMonth => {
                const weekEndInMonth = endOfWeek(weekStartInMonth, {weekStartsOn: 1});
                const daysInWeek = eachDayOfInterval({start: weekStartInMonth, end: weekEndInMonth})
                    .filter(d => isSameMonth(d, monthStart));

                if (daysInWeek.every(d => getCancelledClassesForDay(d) === null)) {
                    monthSeries.data.push({ y: null, originalDate: weekStartInMonth });
                    return;
                }

                let totalCancelled = 0;
                daysInWeek.forEach(day => {
                    const cancelled = getCancelledClassesForDay(day);
                    if (cancelled !== null) totalCancelled += cancelled;
                });
                monthSeries.data.push({ y: totalCancelled, originalDate: weekStartInMonth });
            });
            
            while(monthSeries.data.length < 5) monthSeries.data.push({ y: null, originalDate: new Date() });

            if (monthSeries.data.some(d => d.y !== null && d.y > 0)) {
                series.push({ ...monthSeries, data: monthSeries.data.slice(0,5) });
            }
        });
    }
    
    const transformedData = xLabels.map((label, index) => {
        const dataPoint: { [key: string]: any } = { xLabel: label };
        series.forEach(s => {
            dataPoint[s.name] = s.data[index]?.y;
        });
        return dataPoint;
    });

    const config: ChartConfig = {};
    series.forEach((s, index) => {
        config[s.name] = {
            label: s.name,
            color: `var(--chart-${(index % 5) + 1})`
        };
    });

    const allValues = series.flatMap(s => s.data).map(d => d.y).filter((d): d is number => d !== null);
    const calculatedYMax = allValues.length > 0 ? Math.max(...allValues) : 0;
    const finalYMax = Math.max(5, Math.ceil((calculatedYMax + 1) / 5) * 5);

    return { chartData: transformedData, chartConfig: config, yMax: finalYMax };
  }, [appData, view, recordsMap]);

  if (chartData.length === 0 || Object.keys(chartConfig).length === 0 || chartData.every(d => Object.values(d).slice(1).every(v => v === 0 || v === null))) {
    return <div className="flex items-center justify-center h-48 text-muted-foreground">No cancelled classes to show.</div>;
  }
  
  return (
    <ChartContainer config={chartConfig} className="h-[250px] w-full">
        <LineChart
            accessibilityLayer
            data={chartData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
            <CartesianGrid vertical={false} horizontal={false} />
            <XAxis
                dataKey="xLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
            />
            <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                domain={[0, yMax]}
                allowDecimals={false}
                ticks={[0, yMax]}
            />
            <ChartTooltip
                cursor={true}
                content={<ChartTooltipContent />}
            />
            {Object.keys(chartConfig).map(key => (
                <Line
                    key={key}
                    dataKey={key}
                    type="monotone"
                    stroke={chartConfig[key].color}
                    strokeWidth={2}
                    dot={{ fill: chartConfig[key].color, r: 2, strokeWidth: 0 }}
                    activeDot={{ r: 4, fill: chartConfig[key].color, strokeWidth: 0 }}
                />
            ))}
        </LineChart>
    </ChartContainer>
  );
};

export default CancelledClassesChart;