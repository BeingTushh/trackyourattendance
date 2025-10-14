

import React, { useMemo, useState } from 'react';
import type { Timetable, AttendanceRecord } from '../types';
import { Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from './ui/Card';
import NewAttendanceLineChart from './charts/NewAttendanceLineChart';
import DayOfWeekRadarChart from './charts/DayOfWeekRadarChart';
import SegmentedControl from './ui/SegmentedControl';
import MissedClassesChart from './charts/MissedClassesChart';
import CancelledClassesChart from './charts/CancelledClassesChart';
import { TrendingUpIcon, PieChartIcon, ExclamationTriangleIcon, BanIcon, CalendarDaysIcon, ChevronDownIcon } from './icons/Icons';
import { attendanceService } from '../services/attendanceService';
import { format, isPast, isSameDay, startOfMonth, endOfMonth, addMonths, compareAsc, isWithinInterval } from 'date-fns';
import Dropdown from './ui/Dropdown';

interface AnalyticsScreenProps {
    timetable: Timetable;
    attendanceRecords: AttendanceRecord[];
    startDate: Date;
    endDate: Date;
}

type ChartView = 'weekly' | 'monthly';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    description?: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, description }) => (
    <Card>
        <CardHeader>
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {icon}
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            {description && <CardDescription>{description}</CardDescription>}
        </CardContent>
    </Card>
);

import Breadcrumb from './ui/Breadcrumb';

const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({ timetable, attendanceRecords, startDate, endDate }) => {
    const [trendView, setTrendView] = React.useState<ChartView>('weekly');
    const [missedClassesView, setMissedClassesView] = React.useState<ChartView>('weekly');
    const [cancelledClassesView, setCancelledClassesView] = React.useState<ChartView>('weekly');
    const [selectedMonth, setSelectedMonth] = useState<string>('overall');
    const [showAllStats, setShowAllStats] = useState<boolean>(false);

    const chartOptions = [
        { label: 'Weekly', value: 'weekly' },
        { label: 'Monthly', value: 'monthly' },
    ];
    
    const appData = { timetable, attendanceRecords, startDate, endDate };

    // Generate list of months from semester start date to current date
    const availableMonths = useMemo(() => {
        const months = [{ label: 'Overall', value: 'overall' }];
        const currentDate = new Date();
        let startDateCopy = new Date(startDate);
        
        // Ensure we're working with the first day of each month
        startDateCopy = startOfMonth(startDateCopy);
        const endDateMonth = startOfMonth(currentDate);
        
        // Add months from semester start to current month
        while (compareAsc(startDateCopy, endDateMonth) <= 0) {
            months.push({
                label: format(startDateCopy, 'MMMM yyyy'),
                value: format(startDateCopy, 'yyyy-MM')
            });
            startDateCopy = addMonths(startDateCopy, 1);
        }
        
        return months;
    }, [startDate]);

    // Calculate analytics stats
    const stats = useMemo(() => {
        const recordsMap = new Map(attendanceRecords.map(r => [r.date, r]));
        let totalScheduled = 0;
        let totalAttended = 0;
        let totalMissed = 0;
        let totalCancelled = 0;
        let fullDayLeaves = 0;
        
        // Determine date range based on selected month
        let startDateToUse = new Date(startDate);
        let endDateToUse = new Date(endDate);
        const currentDate = new Date();
        
        // Adjust date range for selected month
        let isCurrentOrFutureMonth = false;
        let selectedMonthName = "Overall";
        
        if (selectedMonth !== 'overall') {
            const selectedMonthDate = new Date(selectedMonth + '-01');
            startDateToUse = startOfMonth(selectedMonthDate);
            endDateToUse = endOfMonth(selectedMonthDate);
            selectedMonthName = format(selectedMonthDate, 'MMMM');
            
            // Check if this is current or future month
            const currentMonthStart = startOfMonth(currentDate);
            isCurrentOrFutureMonth = compareAsc(selectedMonthDate, currentMonthStart) >= 0;
            
            // Don't include future dates
            if (compareAsc(endDateToUse, currentDate) > 0) {
                endDateToUse = currentDate;
            }
        } else {
            // For overall, don't include future dates
            if (compareAsc(endDateToUse, currentDate) > 0) {
                endDateToUse = currentDate;
            }
            isCurrentOrFutureMonth = true;
        }
        
        // Iterate through each day in the date range
        let currentDateIter = new Date(startDateToUse);
        while (compareAsc(currentDateIter, endDateToUse) <= 0) {
            // Skip future dates
            if (compareAsc(currentDateIter, currentDate) > 0) {
                currentDateIter = new Date(currentDateIter.setDate(currentDateIter.getDate() + 1));
                continue;
            }
            
            // Get scheduled classes for this day
            const classesOnDay = attendanceService.getClassesForDay(currentDateIter, timetable);
            
            // Format date to match record format (YYYY-MM-DD)
            const dateKey = format(currentDateIter, 'yyyy-MM-dd');
            const record = recordsMap.get(dateKey);
            
            // Default values if no attendance record exists
            const cancelledOnDay = record ? (record.cancelledClasses || 0) : 0;
            const attendedOnDay = record ? (record.attendedClasses || 0) : 0;
            const actualScheduledOnDay = Math.max(0, classesOnDay - cancelledOnDay);
            
            // Update totals
            totalScheduled += actualScheduledOnDay;
            totalAttended += attendedOnDay;
            totalMissed += Math.max(0, actualScheduledOnDay - attendedOnDay);
            totalCancelled += cancelledOnDay;
            
            // Count full day leaves (attended = 0 and scheduled > 0)
            if (attendedOnDay === 0 && actualScheduledOnDay > 0) {
                fullDayLeaves++;
            }
            
            // Move to next day
            currentDateIter = new Date(currentDateIter.setDate(currentDateIter.getDate() + 1));
        }

        // Calculate additional stats
        const attendancePercentage = totalScheduled > 0 
            ? Math.round((totalAttended / totalScheduled) * 100) 
            : 0;
            
        // Calculate classes needed to hit 75%
        let classesToHit75 = "--";
        if (isCurrentOrFutureMonth && totalScheduled > 0) {
            const currentPercentage = totalAttended / totalScheduled;
            if (currentPercentage < 0.75) {
                // Formula: (0.75 * totalClasses - currentAttended) / 0.25
                const classesNeeded = Math.ceil((0.75 * totalScheduled - totalAttended) / 0.25);
                classesToHit75 = classesNeeded.toString();
            } else {
                classesToHit75 = "0"; // Already at or above 75%
            }
        }
        
        // Calculate remaining bunks
        let remainingBunks = "--";
        if (isCurrentOrFutureMonth && totalScheduled > 0) {
            // Maximum allowed misses is 25% of total scheduled
            const maxAllowedMisses = Math.floor(totalScheduled * 0.25);
            const remainingMisses = Math.max(0, maxAllowedMisses - totalMissed);
            remainingBunks = remainingMisses.toString();
        }
        
        // Calculate allowed full leave days
        let allowedFullLeaveDays = "--";
        if (isCurrentOrFutureMonth) {
            // Assuming average classes per day from the timetable
            const avgClassesPerDay = 4; // This is an assumption, could be calculated from timetable
            const remainingMisses = remainingBunks !== "--" ? parseInt(remainingBunks) : 0;
            if (remainingMisses > 0) {
                const fullDaysAllowed = Math.floor(remainingMisses / avgClassesPerDay);
                allowedFullLeaveDays = fullDaysAllowed.toString();
            } else {
                allowedFullLeaveDays = "0";
            }
        }

        return {
            totalScheduled,
            totalAttended,
            totalMissed,
            totalCancelled,
            fullDayLeaves,
            attendancePercentage,
            classesToHit75,
            remainingBunks,
            allowedFullLeaveDays,
            selectedMonthName
        };
    }, [attendanceRecords, timetable, selectedMonth, startDate, endDate]);

    return (
        <div className="max-w-7xl mx-auto">
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold">Attendance Stats</h2>
                <div className="z-50">
                    <Dropdown 
                        options={availableMonths}
                        value={selectedMonth}
                        onValueChange={(value) => {
                            setSelectedMonth(value);
                        }}
                        placeholder="Select Month"
                        className="whitespace-nowrap"
                        align="end"
                        side="bottom"
                    />
                </div>
            </div>

            {/* Attendance Stats List */}
            <div className="mb-8">
                <ul className="space-y-2">
                    <li className="flex items-center justify-between p-4 bg-primary/10 rounded-md">
                        <div className="flex items-center gap-2">
                            <TrendingUpIcon className="h-6 w-6 text-primary"/>
                            <span className="font-semibold text-lg">{`${stats.selectedMonthName} Attendance`}</span>
                        </div>
                        <span className="font-bold text-xl text-primary">{`${stats.attendancePercentage}%`}</span>
                    </li>
                    
                    <li className="flex items-center justify-between p-3 bg-background rounded-md">
                        <div className="flex items-center gap-2">
                            <PieChartIcon className="h-5 w-5 text-muted-foreground"/>
                            <span>Classes Attended/Held</span>
                        </div>
                        <span className="font-bold">{`${stats.totalAttended}/${stats.totalScheduled}`}</span>
                    </li>
                    <li className="flex items-center justify-between p-3 bg-background rounded-md">
                        <div className="flex items-center gap-2">
                            <ExclamationTriangleIcon className="h-5 w-5 text-muted-foreground"/>
                            <span>Classes Bunked</span>
                        </div>
                        <span className="font-bold">{stats.totalMissed}</span>
                    </li>
                    
                    {/* Additional stats that can be toggled */}
                    {showAllStats && (
                        <>
                            <li className="flex items-center justify-between p-3 bg-background rounded-md">
                                <div className="flex items-center gap-2">
                                    <BanIcon className="h-5 w-5 text-muted-foreground"/>
                                    <span>Classes Cancelled</span>
                                </div>
                                <span className="font-bold">{stats.totalCancelled}</span>
                            </li>
                            <li className="flex items-center justify-between p-3 bg-background rounded-md">
                                <div className="flex items-center gap-2">
                                    <CalendarDaysIcon className="h-5 w-5 text-muted-foreground"/>
                                    <span>Full Day Leaves</span>
                                </div>
                                <span className="font-bold">{stats.fullDayLeaves}</span>
                            </li>
                            
                            <li className="flex items-center justify-between p-3 bg-background rounded-md">
                                <div className="flex items-center gap-2">
                                    <PieChartIcon className="h-5 w-5 text-muted-foreground"/>
                                    <span>Classes to Hit 75%</span>
                                </div>
                                <span className="font-bold text-primary">{stats.classesToHit75}</span>
                            </li>
                            
                            <li className="flex items-center justify-between p-3 bg-background rounded-md">
                                <div className="flex items-center gap-2">
                                    <ExclamationTriangleIcon className="h-5 w-5 text-muted-foreground"/>
                                    <span>Remaining Bunks</span>
                                </div>
                                <span className="font-bold text-primary">{stats.remainingBunks}</span>
                            </li>
                            
                            <li className="flex items-center justify-between p-3 bg-background rounded-md">
                                <div className="flex items-center gap-2">
                                    <CalendarDaysIcon className="h-5 w-5 text-muted-foreground"/>
                                    <span>Allowed Full Leave Days</span>
                                </div>
                                <span className="font-bold text-primary">{stats.allowedFullLeaveDays}</span>
                            </li>
                        </>
                    )}
                </ul>
                
                {/* See More/Less Button */}
                <div className="mt-4 flex justify-center">
                    <button
                        onClick={() => setShowAllStats(!showAllStats)}
                        className="px-4 py-2 text-sm font-medium text-primary hover:text-primary/80 hover:bg-primary/10 rounded-md transition-colors"
                    >
                        {showAllStats ? 'See Less' : 'See More'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="lg:col-span-2 p-4 bg-background rounded-lg">
                    <div className="flex items-center justify-between w-full mb-4">
                        <div>
                            <h3 className="text-lg font-bold">Attendance</h3>
                            <p className="text-sm text-muted-foreground">{trendView === 'weekly' ? 'Each day of the week' : 'Each week of the month'}</p>
                        </div>
                        <SegmentedControl
                            options={chartOptions}
                            value={trendView}
                            onValueChange={(val) => setTrendView(val as ChartView)}
                            className="bg-background/80 border border-border/30"
                        />
                    </div>
                    <div key={trendView}>
                       <NewAttendanceLineChart appData={appData} view={trendView} />
                    </div>
                </div>

                <div className="p-4 bg-background rounded-lg">
                    <div className="flex items-center justify-between w-full mb-4">
                         <div>
                            <h3 className="text-lg font-bold">Missed Classes</h3>
                            <p className="text-sm text-muted-foreground">{missedClassesView === 'weekly' ? 'Each day of the week' : 'Each week of the month'}</p>
                        </div>
                        <SegmentedControl
                            options={chartOptions}
                            value={missedClassesView}
                            onValueChange={(val) => setMissedClassesView(val as ChartView)}
                            className="bg-background/80 border border-border/30"
                        />
                    </div>
                    <div key={missedClassesView}>
                        <MissedClassesChart appData={appData} view={missedClassesView} showLegend={false} />
                    </div>
                </div>

                <div className="p-4 bg-background rounded-lg">
                    <div className="flex items-center justify-between w-full mb-4">
                         <div>
                            <h3 className="text-lg font-bold">Cancelled Classes</h3>
                            <p className="text-sm text-muted-foreground">{cancelledClassesView === 'weekly' ? 'Each day of the week' : 'Each week of the month'}</p>
                        </div>
                        <SegmentedControl
                            options={chartOptions}
                            value={cancelledClassesView}
                            onValueChange={(val) => setCancelledClassesView(val as ChartView)}
                            className="bg-background/80 border border-border/30"
                        />
                    </div>
                    <div key={cancelledClassesView}>
                        <CancelledClassesChart appData={appData} view={cancelledClassesView} />
                    </div>
                </div>

                <div className="p-4 bg-background rounded-lg">
                    <div className="mb-4">
                        <h3 className="text-lg font-bold">Day of Week Performance</h3>
                        <p className="text-sm text-muted-foreground">Your average attendance percentage by day.</p>
                    </div>
                    <DayOfWeekRadarChart appData={appData} />
                </div>
            </div>
        </div>
    );
};

export default AnalyticsScreen;