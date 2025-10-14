
import React, { useMemo } from 'react';
import type { EnrichedFriend, AppData, AttendanceReport } from '../types';
import { motion } from 'framer-motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/Card';
import { PieChartIcon, TargetIcon, ExclamationTriangleIcon, StarIcon } from './icons/Icons';
import { attendanceService } from '../services/attendanceService';
import { format, isBefore, isSameDay } from 'date-fns';

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; description?: string }> = ({ title, value, icon, description }) => (
  <Card className="bg-muted/30">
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

const FriendDetailView: React.FC<{ friend: EnrichedFriend }> = ({ friend }) => {
    const { report, app_data } = friend;

    const last7DaysDetailedLog = useMemo(() => {
        if (!app_data) return [];
        
        const today = new Date();
        const dates = Array.from({ length: 7 }, (_, i) => {
            const d = new Date();
            d.setDate(today.getDate() - (6 - i));
            d.setHours(0, 0, 0, 0);
            return d;
        });

        const recordsMap = new Map(app_data.attendanceRecords.map(r => [r.date, r]));

        return dates.map(date => {
            const dayName = format(date, 'EEE');
            const classesOnDay = attendanceService.getClassesForDay(date, app_data.timetable);
            const dateString = format(date, 'yyyy-MM-dd');
            
            const holidayInfo = attendanceService.isHoliday(date, app_data.customHolidays, app_data.deletedDefaultHolidays, app_data.settings.attendance.includeHolidays);
            const isWorking = classesOnDay > 0 && !holidayInfo.isHoliday;

            if (!isWorking) {
                return { day: dayName, status: holidayInfo.reason || 'Off Day' };
            }
            
            const record = recordsMap.get(dateString);
            if (record) {
                const attended = record.attendedClasses;
                const cancelled = record.cancelledClasses ?? 0;
                const actualScheduled = Math.max(0, classesOnDay - cancelled);
                return { day: dayName, status: `${attended}/${actualScheduled} Attended` };
            }
            
            if (isBefore(date, today) && !isSameDay(date, today)) {
                return { day: dayName, status: `0/${classesOnDay} Missed` };
            }

            return { day: dayName, status: `${classesOnDay} Scheduled` };
        }).filter(log => log.day !== 'Sun');
    }, [app_data]);

    return (
        <motion.div
            key="friend-detail"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: '-0.5rem' }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="pb-4"
        >
            <div className="bg-background/50 p-4 rounded-b-lg space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard 
                      title="Current Attendance" 
                      value={`${report.currentAttendancePercentage}%`}
                      icon={<PieChartIcon className="h-4 w-4 text-muted-foreground"/>}
                      description={`${report.classesAttended} attended / ${report.classesAttended + report.classesMissed} logged`}
                  />
                  <StatCard 
                      title={`Classes to Hit ${app_data.settings.attendance.targetPercentage}%`}
                      value={report.classesToAttendForTarget}
                      icon={<TargetIcon className="h-4 w-4 text-muted-foreground"/>}
                      description="Minimum classes they must attend"
                  />
                  <StatCard 
                      title="Remaining Bunks" 
                      value={report.bunkableClasses}
                      icon={<ExclamationTriangleIcon className="h-4 w-4 text-muted-foreground"/>}
                      description={`Classes they can miss and still hit ${app_data.settings.attendance.targetPercentage}%`}
                  />
                  <StatCard 
                      title="Allowed Full Leave Days" 
                      value={report.allowedLeaveDays}
                      icon={<StarIcon className="h-4 w-4 text-muted-foreground"/>}
                      description="Full days they can skip"
                  />
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-2">Last 7 Days Activity</h4>
                  <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2 text-sm">
                    {last7DaysDetailedLog.map(log => (
                      <li key={log.day} className="flex flex-col items-center justify-center p-2 bg-muted/30 rounded-md text-center">
                        <span className="font-semibold text-muted-foreground">{log.day}</span>
                        <span className="text-foreground text-xs mt-1">{log.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
            </div>
        </motion.div>
    );
};

export default FriendDetailView;
