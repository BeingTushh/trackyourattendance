

import React, { useState, useMemo } from 'react';
import type { AttendanceReport, Timetable, CustomHoliday, AttendanceRecord, SettingsData } from '../types';
import { BriefcaseIcon, CalendarDaysIcon, CheckBadgeIcon, ChartBarIcon, StarIcon, ExclamationTriangleIcon, PieChartIcon, TargetIcon, CheckIcon, PencilIcon, PlusIcon, BanIcon } from './icons/Icons';
import { isToday, isPast, format, getDay, isSameDay, addMonths, isSameMonth, startOfMonth, compareAsc } from 'date-fns';
import Checkbox from './ui/Checkbox';
import { Calendar } from './ui/calendar';
import AllHolidaysModal from './AllHolidaysModal';
import AttendanceLogModal from './AttendanceLogModal';
import WeeklyAttendanceChart from './WeeklyAttendanceChart';
import SegmentedControl from './ui/SegmentedControl';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from './ui/Card';
import Dropdown from './ui/Dropdown';
import { attendanceService } from '../services/attendanceService';


interface DashboardScreenProps {
  report: AttendanceReport;
  timetable: Timetable;
  settings: SettingsData;
  startDate: Date;
  endDate: Date;
  customHolidays: CustomHoliday[];
  deletedDefaultHolidays: string[];
  attendanceRecords: AttendanceRecord[];
  onLogAttendance: (date: Date, attendedClasses: number, cancelledClasses: number) => void;
  onClearLog: (date: Date) => void;
  onAddHoliday: (holiday: CustomHoliday) => void;
  onDeleteHolidays: (holidays: { date: Date; isCustom?: boolean }[]) => void;
  onOpenLogModal: (day: Date) => void;
  onOpenAllHolidaysModal: () => void;
  onOpenAddHolidayModal: () => void;
}

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color?: string; description?: string }> = ({ title, value, icon, description }) => (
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

const DailyLogItem: React.FC<{
    day: Date;
    classesOnDay: number;
    record: AttendanceRecord | undefined;
    onEdit: () => void;
    canLog: boolean;
}> = ({ day, classesOnDay, record, onEdit, canLog }) => {
    const attendedClasses = record?.attendedClasses;
    const cancelledClasses = record?.cancelledClasses ?? 0;
    const isMarked = typeof attendedClasses === 'number';
    const actualScheduled = classesOnDay - cancelledClasses;

    const getStatusColor = () => {
        if (!isMarked) return 'border-border/30';
        if (attendedClasses === actualScheduled) return 'border-chart-2';
        if (attendedClasses === 0 && actualScheduled > 0) return 'border-destructive';
        return 'border-chart-5';
    };

    return (
        <div className={`bg-background/50 border-l-4 p-3 rounded-md transition-colors ${getStatusColor()}`}>
           <div className="flex items-center justify-between">
               <div>
                   <p className="font-semibold text-foreground">{format(day, 'MMMM d, EEE')}</p>
                   {isMarked ? (
                        <p className="text-xs text-muted-foreground">
                            Attended: {attendedClasses}/{actualScheduled}
                            {cancelledClasses > 0 && `, Cancelled: ${cancelledClasses}`}
                        </p>
                   ) : (
                        <p className="text-xs text-muted-foreground">Classes scheduled: {classesOnDay}</p>
                   )}
               </div>
               <button 
                disabled={!canLog} 
                onClick={onEdit} 
                className="p-2 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-muted-foreground hover:text-foreground"
                aria-label={`Log attendance for ${format(day, 'MMMM d')}`}
               >
                   <PencilIcon className="h-5 w-5"/>
               </button>
           </div>
       </div>
    );
};


import Breadcrumb from './ui/Breadcrumb';

const DashboardScreen: React.FC<DashboardScreenProps> = ({ 
  report, timetable, settings, startDate, endDate, customHolidays, 
  deletedDefaultHolidays, attendanceRecords, 
  onLogAttendance, onClearLog, onAddHoliday, onDeleteHolidays,
  onOpenLogModal, onOpenAllHolidaysModal, onOpenAddHolidayModal
}) => {
  const [holidayMode, setHolidayMode] = useState<'list' | 'edit'>('list');
  const [selectedHolidays, setSelectedHolidays] = useState<{ date: Date; isCustom?: boolean }[]>([]);
  const [chartView, setChartView] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));

  // Generate list of months from semester start date to current date
  const availableMonths = useMemo(() => {
    const months = [];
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

  // Get the selected month name for display
  const getSelectedMonthName = () => {
    const selectedDate = new Date(selectedMonth + '-01'); // Add day to make valid date
    return format(selectedDate, 'MMMM yyyy');
  };

  // Get the workingDaysList based on selected month
  const getMonthlyWorkingDays = () => {
    const selectedDate = new Date(selectedMonth + '-01');
    const selectedYear = selectedDate.getFullYear();
    const selectedMonthIndex = selectedDate.getMonth();
    const currentDate = new Date();
    const isCurrentMonth = currentDate.getMonth() === selectedMonthIndex && 
                           currentDate.getFullYear() === selectedYear;
    
    // For current month, use the report's workingDaysList
    if (isCurrentMonth) {
      return report.workingDaysList;
    } 
    
    // For past months, generate a list of working days
    else {
      // Get the first and last day of the selected month
      const firstDayOfMonth = new Date(selectedYear, selectedMonthIndex, 1);
      const lastDayOfMonth = new Date(selectedYear, selectedMonthIndex + 1, 0);
      
      // Create array of all days in the month
      const daysInMonth = [];
      const currentDay = new Date(firstDayOfMonth);
      
      while (currentDay <= lastDayOfMonth) {
        // Only include days after semester start date
        if (currentDay >= startDate) {
          // Check if the day is a working day (not a holiday)
          const dayString = format(currentDay, 'yyyy-MM-dd');
          const holidayInfo = attendanceService.isHoliday(
            new Date(currentDay), 
            customHolidays, 
            deletedDefaultHolidays, 
            settings.attendance.includeHolidays
          );
          
          // If it's not a holiday and has classes scheduled, add to working days
          if (!holidayInfo.isHoliday) {
            const classesOnDay = attendanceService.getClassesForDay(new Date(currentDay), timetable);
            if (classesOnDay > 0) {
              daysInMonth.push(new Date(currentDay));
            }
          }
        }
        
        // Move to next day
        currentDay.setDate(currentDay.getDate() + 1);
      }
      
      return daysInMonth;
    }
  };

  const handleHolidaySelect = (holiday: { date: Date; isCustom?: boolean }) => {
    setSelectedHolidays(prev => {
      if (prev.some(h => isSameDay(h.date, holiday.date))) {
        return prev.filter(h => !isSameDay(h.date, holiday.date));
      } else {
        return [...prev, holiday];
      }
    });
  };
  
  const handleDeleteClick = () => {
    if (selectedHolidays.length === 0) return;
    onDeleteHolidays(selectedHolidays);
    setSelectedHolidays([]);
    setHolidayMode('list');
  };

  const handleHolidayModeChange = (newMode: 'list' | 'edit') => {
      setHolidayMode(newMode);
      if (newMode === 'list') {
          setSelectedHolidays([]);
      }
  }
  
  const attendanceMap = new Map(attendanceRecords.map(r => [r.date, r]));
  
  const chartOptions = [
      { label: 'Daily', value: 'daily' },
      { label: 'Weekly', value: 'weekly' },
      { label: 'Monthly', value: 'monthly' },
  ];

  const holidayOptions = [
      { label: 'List', value: 'list' },
      { label: 'Edit', value: 'edit' },
  ];

  return (
    <div className="space-y-4 md:space-y-8">
      
       <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard 
              title="Current Attendance" 
              value={`${report.currentAttendancePercentage}%`}
              icon={<PieChartIcon className="h-4 w-4 text-muted-foreground"/>}
              description={`${report.classesAttended} attended / ${report.classesAttended + report.classesMissed} logged`}
          />
          <StatCard 
              title={`Classes to Hit ${settings.attendance.targetPercentage}%`}
              value={report.classesToAttendForTarget}
              icon={<TargetIcon className="h-4 w-4 text-muted-foreground"/>}
              description="Minimum classes you must attend"
          />
          <StatCard 
              title="Remaining Bunks" 
              value={report.bunkableClasses}
              icon={<ExclamationTriangleIcon className="h-4 w-4 text-muted-foreground"/>}
              description={`Classes you can miss and still hit ${settings.attendance.targetPercentage}%`}
          />
          <StatCard 
              title="Allowed Full Leave Days" 
              value={report.allowedLeaveDays}
              icon={<StarIcon className="h-4 w-4 text-muted-foreground"/>}
              description="Full days you can skip"
          />
      </div>

      <Card>
        <CardHeader>
          <div className="flex w-full flex-wrap items-start justify-between gap-x-2 gap-y-4">
            <div>
              <CardTitle>Attendance Trends</CardTitle>
              <CardDescription>Visualize over different periods.</CardDescription>
            </div>
            <div className="shrink-0 self-end">
                <div className="hidden md:block">
                    <SegmentedControl
                        options={chartOptions}
                        value={chartView}
                        onValueChange={(val) => setChartView(val as 'daily' | 'weekly' | 'monthly')}
                    />
                </div>
                <div className="md:hidden w-full flex justify-end">
                    <Dropdown
                        options={chartOptions}
                        value={chartView}
                        onValueChange={(val) => setChartView(val as 'daily' | 'weekly' | 'monthly')}
                        className="ml-auto"
                        align="end"
                    />
                </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div key={chartView}>
            <WeeklyAttendanceChart
              timetable={timetable}
              attendanceRecords={attendanceRecords}
              view={chartView}
              startDate={startDate}
              endDate={endDate}
            />
          </div>
        </CardContent>
      </Card>


      <div className="grid gap-4 md:gap-8 lg:grid-cols-2">
          <div>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-x-4">
                  <div className="flex items-center space-x-2">
                    <CardTitle>Daily Log</CardTitle>
                  </div>
                  <div className="w-48 flex justify-end">
                    <Dropdown 
                      options={availableMonths}
                      value={selectedMonth}
                      onValueChange={(value) => {
                        setSelectedMonth(value);
                      }}
                      placeholder="Select Month"
                      className="whitespace-nowrap"
                    />
                  </div>
              </CardHeader>
              <CardContent className="pr-2">
                <div className="space-y-3 max-h-96 overflow-y-auto">
                    {getMonthlyWorkingDays().map((day) => {
                        const dayString = format(day, 'yyyy-MM-dd');
                        const record = attendanceMap.get(dayString);
                        const canLog = isToday(day) || isPast(day);
                        const classesOnDay = attendanceService.getClassesForDay(day, timetable);
                        if (classesOnDay === 0) return null;

                        return (
                          <DailyLogItem 
                            key={day.toISOString()}
                            day={day}
                            classesOnDay={classesOnDay}
                            record={record}
                            onEdit={() => onOpenLogModal(day)}
                            canLog={canLog}
                          />
                        );
                    }).filter(Boolean)}
                </div>
              </CardContent>
            </Card>
          </div>
          <div>
            <Card>
                <CardHeader>
                    <CardTitle>Holidays</CardTitle>
                    <div className="flex items-center space-x-2">
                        <SegmentedControl
                            options={holidayOptions}
                            value={holidayMode}
                            onValueChange={(val) => handleHolidayModeChange(val as 'list' | 'edit')}
                        />

                        {holidayMode === 'list' ? (
                            <button onClick={onOpenAddHolidayModal} className="p-1 rounded-full text-muted-foreground hover:bg-accent transition-colors cursor-pointer" aria-label="Add Holiday">
                                <PlusIcon className="h-5 w-5" />
                            </button>
                        ) : (
                            <button
                                onClick={handleDeleteClick}
                                disabled={selectedHolidays.length === 0}
                                className="px-3 py-1 text-xs font-medium rounded-md bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors disabled:text-muted-foreground disabled:cursor-not-allowed"
                            >
                                Delete ({selectedHolidays.length})
                            </button>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                {report.holidaysList.length > 0 ? (
                    <div className="space-y-2">
                      <ul className="space-y-3 max-h-[20.5rem] overflow-y-auto pr-2">
                          {report.holidaysList.map((holiday) => {
                              const isEditable = holidayMode === 'edit';
                              const isDeletable = holiday.reason !== 'Sunday' && holiday.reason !== '3rd Saturday';
                              const isSelected = isEditable && isDeletable && selectedHolidays.some(d => isSameDay(d.date, holiday.date));
                              return (
                                  <li key={`${holiday.date.toISOString()}-${holiday.reason}`} className={`flex items-center p-2 rounded-md transition-all duration-200 text-sm ${isSelected ? 'bg-primary/10' : 'bg-background'} ${isEditable && !isDeletable ? 'opacity-60' : ''}`}>
                                      <div className="w-7 h-5 flex items-center justify-center">
                                          {isEditable ? (
                                              isDeletable ? (
                                                  <Checkbox
                                                      id={`holiday-${holiday.date.toISOString()}`}
                                                      checked={isSelected}
                                                      onChange={() => handleHolidaySelect(holiday)}
                                                  />
                                              ) : (
                                                  <BanIcon className="h-4 w-4 text-muted-foreground" />
                                              )
                                          ) : null}
                                      </div>
                                      <span className="font-medium text-foreground flex-1">{holiday.reason}</span>
                                      <span className="text-sm text-muted-foreground">{format(holiday.date, 'dd MMM')}</span>
                                  </li>
                              )
                          })}
                      </ul>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">No holidays this month.</p>
                )}
                {holidayMode === 'list' && (
                    <div className="mt-4 flex justify-center">
                        <button onClick={onOpenAllHolidaysModal} className="text-sm font-medium text-primary hover:text-primary/80 hover:bg-primary/10 px-4 py-2 rounded-md transition-colors">
                            See all
                        </button>
                    </div>
                )}
                </CardContent>
            </Card>
          </div>
      </div>
    </div>
  );
};

export default DashboardScreen;