

import {
  endOfMonth,
  eachDayOfInterval,
  isSunday,
  isSaturday,
  isSameDay,
  isBefore,
  format,
  getDay,
} from 'date-fns';
import type { Timetable, AttendanceReport, AttendanceRecord, CustomHoliday } from '../types';
import { INDIAN_HOLIDAYS } from '../constants';

const PARSED_INDIAN_HOLIDAYS = INDIAN_HOLIDAYS.map(holiday => ({
  name: holiday.name,
  date: new Date(holiday.date.replace(/-/g, '/')),
}));

export const getClassesForDay = (day: Date, timetable: Timetable): number => {
   const dayIndex = getDay(day); // Sun=0, Mon=1, ..., Sat=6
   if (dayIndex === 0) return 0;
   const dayNameMap: (keyof Timetable)[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
   const dayName = dayNameMap[dayIndex - 1];
   return timetable[dayName] || 0;
}

export const isHoliday = (
    day: Date,
    customHolidays: CustomHoliday[],
    deletedDefaultHolidays: string[],
    includeHolidays: boolean
): { isHoliday: boolean; reason: string; isCustom?: boolean } => {
    let holiday = false;
    let reason = '';
    let isCustom = false;

    if (isSunday(day)) {
        holiday = true;
        reason = 'Sunday';
    } else if (includeHolidays) {
        const dayString = format(day, 'yyyy-MM-dd');
        if (deletedDefaultHolidays.includes(dayString)) {
            return { isHoliday: false, reason: '', isCustom: false };
        }

        const govHoliday = PARSED_INDIAN_HOLIDAYS.find(h => isSameDay(h.date, day));
        const customHoliday = customHolidays.find(h => isSameDay(h.date, day));

        if (isSaturday(day) && day.getDate() > 14 && day.getDate() < 22) {
            holiday = true;
            reason = '3rd Saturday';
        } else if (govHoliday) {
            holiday = true;
            reason = govHoliday.name;
        } else if (customHoliday) {
            holiday = true;
            reason = customHoliday.name;
            isCustom = true;
        }
    }

    return { isHoliday: holiday, reason, isCustom };
};

const generateReport = (
  timetable: Timetable,
  startDate: Date,
  customHolidays: CustomHoliday[],
  attendanceRecords: AttendanceRecord[],
  deletedDefaultHolidays: string[],
  includeHolidays: boolean,
  targetPercentage: number,
): AttendanceReport => {
  const today = new Date();
  const currentMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const currentMonthEnd = endOfMonth(today);

  const holidaysList: { date: Date; reason: string, isCustom?: boolean }[] = [];
  const workingDaysList: Date[] = [];

  const monthDays = eachDayOfInterval({
    start: currentMonthStart,
    end: currentMonthEnd,
  }).filter(day => !isBefore(day, startDate));

  monthDays.forEach(day => {
    const holidayInfo = isHoliday(day, customHolidays, deletedDefaultHolidays, includeHolidays);
    if (holidayInfo.isHoliday) {
      holidaysList.push({ date: day, reason: holidayInfo.reason, isCustom: holidayInfo.isCustom });
    } else {
      workingDaysList.push(day);
    }
  });

  const recordsMap = new Map(attendanceRecords.map(r => [r.date, r]));

  let totalScheduledClasses = 0;
  workingDaysList.forEach(day => {
      const dayString = format(day, 'yyyy-MM-dd');
      const record = recordsMap.get(dayString);
      const cancelledOnDay = record?.cancelledClasses ?? 0;
      const baseScheduled = getClassesForDay(day, timetable);
      totalScheduledClasses += Math.max(0, baseScheduled - cancelledOnDay);
  });

  let classesAttended = 0;
  let classesMissed = 0;

  attendanceRecords.forEach(record => {
      const recordDate = new Date(record.date.replace(/-/g, '/'));
      if (workingDaysList.some(d => isSameDay(d, recordDate))) {
          const classesOnDay = getClassesForDay(recordDate, timetable);
          const cancelledOnDay = record.cancelledClasses ?? 0;
          const actualScheduledOnDay = Math.max(0, classesOnDay - cancelledOnDay);
          
          if (record.attendedClasses >= 0 && record.attendedClasses <= actualScheduledOnDay) {
              classesAttended += record.attendedClasses;
              classesMissed += (actualScheduledOnDay - record.attendedClasses);
          }
      }
  });
  
  const minimumClassesForTarget = Math.ceil(totalScheduledClasses * (targetPercentage / 100));
  
  const totalClassesLogged = classesAttended + classesMissed;
  const currentAttendancePercentage = totalClassesLogged > 0 ? (classesAttended / totalClassesLogged) * 100 : 100;

  const classesToAttendForTarget = Math.max(0, minimumClassesForTarget - classesAttended);
  
  const totalBunkableClasses = totalScheduledClasses - minimumClassesForTarget;
  const bunkableClasses = totalBunkableClasses - classesMissed;

  const totalWorkingDays = workingDaysList.length;

  const unloggedWorkingDays = workingDaysList.filter(day => !attendanceRecords.find(r => r.date === format(day, 'yyyy-MM-dd')));
  
  const averageClassesPerDay = unloggedWorkingDays.length > 0 
    ? classesToAttendForTarget / unloggedWorkingDays.length 
    : 0;
  
  let tempBunkable = bunkableClasses;
  let allowedLeaveDays = 0;
  
  const futureWorkingDays = unloggedWorkingDays
    .sort((a, b) => getClassesForDay(a, timetable) - getClassesForDay(b, timetable));
    
  for (const day of futureWorkingDays) {
    const classesOnDay = getClassesForDay(day, timetable);
    if (classesOnDay > 0 && tempBunkable >= classesOnDay) {
      tempBunkable -= classesOnDay;
      allowedLeaveDays++;
    }
  }

  return {
    currentMonth: format(today, 'MMMM yyyy'),
    totalWorkingDays,
    totalScheduledClasses,
    minimumClassesForTarget,
    averageClassesPerDay: parseFloat(averageClassesPerDay.toFixed(2)),
    bunkableClasses: Math.max(0, bunkableClasses),
    allowedLeaveDays,
    workingDaysList,
    holidaysList,
    classesAttended,
    classesMissed,
    currentAttendancePercentage: parseFloat(currentAttendancePercentage.toFixed(2)),
    classesToAttendForTarget,
  };
};

const getAllHolidaysInRange = (
  startDate: Date,
  endDate: Date,
  customHolidays: CustomHoliday[],
  deletedDefaultHolidays: string[],
  includeHolidays: boolean
): { [monthYear: string]: { date: Date; reason: string; isCustom?: boolean }[] } => {
  const allHolidays: { date: Date; reason:string; isCustom?: boolean }[] = [];
  const range = eachDayOfInterval({ start: startDate, end: endDate });

  range.forEach(day => {
    const holidayInfo = isHoliday(day, customHolidays, deletedDefaultHolidays, includeHolidays);
    if (holidayInfo.isHoliday) {
      allHolidays.push({ date: day, reason: holidayInfo.reason, isCustom: holidayInfo.isCustom });
    }
  });

  const holidaysByMonth = allHolidays.reduce((acc, holiday) => {
    const monthYear = format(holiday.date, 'MMMM yyyy');
    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }
    acc[monthYear].push(holiday);
    return acc;
  }, {} as { [monthYear: string]: { date: Date; reason: string; isCustom?: boolean }[] });

  return holidaysByMonth;
};

export const attendanceService = {
  generateReport,
  getAllHolidaysInRange,
  getClassesForDay,
  isHoliday
};