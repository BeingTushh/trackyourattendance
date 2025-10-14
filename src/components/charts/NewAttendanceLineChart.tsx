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
    isSameDay,
    isSameMonth,
} from 'date-fns';
import startOfWeek from 'date-fns/startOfWeek';
import subWeeks from 'date-fns/subWeeks';
import { attendanceService } from '../../services/attendanceService';
import { CartesianGrid, Line, LineChart, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '../ui/chart';
import { TrendingUp } from 'lucide-react';

interface AttendanceLineChartProps {
  appData: Pick<AppData, 'timetable' | 'startDate' | 'endDate' | 'attendanceRecords'>;
  view: 'weekly' | 'monthly';
}

const NewAttendanceLineChart: React.FC<AttendanceLineChartProps> = ({ appData, view }) => {
  const { timetable, startDate, endDate, attendanceRecords } = appData;

  const sortedRecords = useMemo(() => 
    [...attendanceRecords].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [attendanceRecords]
  );
  
  const { chartData, chartConfig } = useMemo(() => {
    const today = new Date();
    const validEndDate = isBefore(endDate, today) ? endDate : today;
    const series: { name: string; data: ({ y: number | null; originalDate: Date })[] }[] = [];
    let xLabels: string[] = [];
    
    if (isBefore(validEndDate, startDate)) return { chartData: [], chartConfig: {} };

    const getDayPercentage = (day: Date): { scheduled: number; attended: number } => {
        const scheduled = attendanceService.getClassesForDay(day, timetable);
        const record = sortedRecords.find(r => isSameDay(new Date(r.date.replace(/-/g, '/')), day));
        const attended = record?.attendedClasses ?? 0;
        return { scheduled, attended };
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
            let cumulativeScheduled = 0;
            let cumulativeAttended = 0;

            const daysInWeek = eachDayOfInterval({start: weekStartDate, end: endOfWeek(weekStartDate, {weekStartsOn: 1})}).slice(0, 6);

            daysInWeek.forEach(day => {
                if(isBefore(day, startDate) || isAfter(day, validEndDate)) {
                    weekData.data.push({ y: null, originalDate: day });
                    return;
                }
                const { scheduled, attended } = getDayPercentage(day);
                cumulativeScheduled += scheduled;
                cumulativeAttended += attended;

                const percentage = cumulativeScheduled > 0 ? (cumulativeAttended / cumulativeScheduled) * 100 : null;
                weekData.data.push({ y: percentage, originalDate: day });
            });
            
            if (weekData.data.some(d => d.y !== null)) {
                series.push(weekData);
            }
        }
        series.reverse();
    }

    if (view === 'monthly') {
        xLabels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'];
        const monthsInInterval = eachMonthOfInterval({ start: startDate, end: validEndDate });

        monthsInInterval.slice(-3).forEach(monthStart => {
            const monthEnd = endOfMonth(monthStart);
            const weeksInMonth = eachWeekOfInterval({start: monthStart, end: monthEnd}, { weekStartsOn: 1 });
            const monthSeries: { name: string; data: ({ y: number | null; originalDate: Date })[] } = { name: format(monthStart, 'MMMM'), data: [] };

            weeksInMonth.forEach(weekStart => {
                const weekEnd = endOfWeek(weekStart, {weekStartsOn: 1});
                const daysInThisWeekSegment = eachDayOfInterval({start: weekStart, end: weekEnd})
                    .filter(d => isSameMonth(d, monthStart) && !isBefore(d, startDate) && !isAfter(d, validEndDate));

                let scheduled = 0;
                let attended = 0;
                daysInThisWeekSegment.forEach(day => {
                    const dayData = getDayPercentage(day);
                    scheduled += dayData.scheduled;
                    attended += dayData.attended;
                });
                
                const percentage = scheduled > 0 ? (attended / scheduled) * 100 : null;
                monthSeries.data.push({ y: percentage, originalDate: weekStart });
            });

            while (monthSeries.data.length < 5) monthSeries.data.push({ y: null, originalDate: new Date() });
            
            if (monthSeries.data.some(d => d.y !== null)) {
                series.push({ ...monthSeries, data: monthSeries.data.slice(0, 5) });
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

    return { chartData: transformedData, chartConfig: config };

  }, [appData, view, sortedRecords]);

  if (chartData.length === 0 || Object.keys(chartConfig).length === 0 || chartData.every(d => Object.keys(d).length === 1)) {
    return (
        <div className="flex items-center justify-center h-48 text-muted-foreground">
            Not enough data to draw a trend line. Keep logging your attendance!
        </div>
    );
  }

  // Calculate trend percentage (example calculation - can be adjusted based on actual data)
  const calculateTrendPercentage = () => {
    if (chartData.length === 0 || Object.keys(chartConfig).length === 0) return 0;
    
    const latestSeries = Object.keys(chartConfig)[0];
    const latestValues = chartData
      .map(d => d[latestSeries])
      .filter((val): val is number => val !== null && val !== undefined);
    
    if (latestValues.length < 2) return 0;
    
    const lastValue = latestValues[latestValues.length - 1];
    const previousValue = latestValues[latestValues.length - 2];
    
    if (previousValue === 0) return 0;
    return ((lastValue - previousValue) / previousValue) * 100;
  };

  const trendPercentage = calculateTrendPercentage();
  const trendText = trendPercentage >= 0 
    ? `Trending up by ${Math.abs(trendPercentage).toFixed(1)}% this ${view === 'weekly' ? 'week' : 'month'}`
    : `Trending down by ${Math.abs(trendPercentage).toFixed(1)}% this ${view === 'weekly' ? 'week' : 'month'}`;

  return (
    <div className="space-y-4">
      <ChartContainer config={chartConfig} className="h-[250px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{
              top: 10,
              right: 10,
              left: 0,
              bottom: 0,
            }}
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
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
              ticks={[0, 25, 50, 75, 100]}
            />
            <ChartTooltip
              cursor={true}
              content={<ChartTooltipContent unit="%" />}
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
        </ResponsiveContainer>
      </ChartContainer>
      
      {Math.abs(trendPercentage) > 0 && (
        <div className="flex w-full items-start gap-2 text-sm">
          <div className="grid gap-2">
            <div className="flex items-center gap-2 leading-none font-medium">
              {trendText} <TrendingUp className="h-4 w-4" />
            </div>
            <div className="text-muted-foreground flex items-center gap-2 leading-none">
              {view === 'weekly' 
                ? "Showing attendance percentage for each day of the week."
                : "Showing attendance percentage for each week of the month."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewAttendanceLineChart;