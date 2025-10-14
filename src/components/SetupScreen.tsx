
import React, { useState, useMemo, useContext } from 'react';
import type { AppData, Timetable, SettingsData } from '../types';
import { BriefcaseIcon, CalendarIcon } from './icons/Icons';
import { format, isBefore } from 'date-fns';
import { Popover, PopoverTrigger, PopoverContent, PopoverContext } from './ui/Popover';
import { Calendar } from './ui/calendar';

const defaultSettings: SettingsData = {
  theme: 'dark',
  notifications: {
    enabled: false,
    time: '17:00',
  },
  attendance: {
    targetPercentage: 75,
    includeHolidays: true,
    lowAttendanceWarning: {
      enabled: true,
      percentage: 80,
    }
  }
};


interface SetupScreenProps {
  onSetupComplete: (data: AppData) => void;
}

const dayKeys: (keyof Timetable)[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const SetupScreen: React.FC<SetupScreenProps> = ({ onSetupComplete }) => {
  const [timetable, setTimetable] = useState<Timetable>({
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    saturday: 0,
  });
  const [startDate, setStartDate] = useState<Date>(new Date());
  const [endDate, setEndDate] = useState<Date | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [startDatePickerOpen, setStartDatePickerOpen] = useState(false);
  const [endDatePickerOpen, setEndDatePickerOpen] = useState(false);
  
  const handleTimetableChange = (day: keyof Timetable, value: string) => {
    const classCount = parseInt(value, 10);
    if (!isNaN(classCount) && classCount >= 0) {
      setTimetable(prev => ({ ...prev, [day]: classCount }));
    } else if (value === '') {
        setTimetable(prev => ({...prev, [day]: 0}));
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!endDate) {
      setError("Please select a semester end date.");
      return;
    }
    if (isBefore(endDate, startDate)) {
      setError("End date cannot be before the start date.");
      return;
    }
    setError(null);
    onSetupComplete({
      timetable,
      startDate,
      endDate,
      customHolidays: [],
      attendanceRecords: [],
      deletedDefaultHolidays: [],
      settings: defaultSettings,
    });
  };

  const isTimetableSet = useMemo(() => Object.values(timetable).reduce((sum, count) => sum + count, 0) > 0, [timetable]);
  const isFormValid = useMemo(() => isTimetableSet && !!endDate, [isTimetableSet, endDate]);
  
  const CalendarWithClose = (props: React.ComponentProps<typeof Calendar>) => {
      const { onSelect } = props;
      const popover = useContext(PopoverContext);
      if(!popover) return null;
      const { onOpenChange } = popover;
      
      return (
          <Calendar
              {...props}
              mode="single"
              onSelect={(date) => {
                  if (onSelect) onSelect(date);
                  onOpenChange(false);
              }}
          />
      )
  }

  return (
    <div className="max-w-2xl mx-auto bg-gradient-to-b from-card to-muted/20 dark:from-card dark:to-black/20 text-card-foreground p-6 sm:p-8 rounded-xl shadow-lg">
      <h2 className="text-2xl sm:text-3xl font-bold text-center mb-2">Get Started</h2>
      <p className="text-center text-muted-foreground mb-6">Let's set up your attendance tracker in a few simple steps.</p>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div>
          <label className="flex items-center text-lg font-medium text-foreground mb-4">
            <BriefcaseIcon className="h-6 w-6 mr-3 text-primary" />
            Step 1: Enter Your Weekly Class Schedule
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {dayKeys.map((day) => (
                <div key={day}>
                    <label htmlFor={day} className="block text-sm font-medium text-muted-foreground capitalize">{day}</label>
                    <input
                        type="number"
                        id={day}
                        name={day}
                        value={timetable[day] === 0 ? '' : timetable[day]}
                        onChange={(e) => handleTimetableChange(day, e.target.value)}
                        min="0"
                        className="mt-1 block w-full px-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focusable-input focus:outline-none sm:text-sm"
                        placeholder="e.g., 4"
                    />
                </div>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="startDate" className="flex items-center text-lg font-medium text-foreground mb-2">
            <CalendarIcon className="h-6 w-6 mr-3 text-primary"/>
            Step 2: Class Starting Date
          </label>
           <Popover open={startDatePickerOpen} onOpenChange={setStartDatePickerOpen}>
              <PopoverTrigger>
                  <button type="button" className="focusable-input mt-1 flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-left font-normal shadow-sm hover:bg-accent focus:outline-none">
                      <span>{startDate ? format(startDate, 'MMMM d, yyyy') : 'Select a date'}</span>
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                  <CalendarWithClose
                      selected={startDate}
                      onSelect={(date) => date && setStartDate(date)}
                  />
              </PopoverContent>
          </Popover>
        </div>
        
        <div>
           <label className="flex items-center text-lg font-medium text-foreground mb-2">
            <CalendarIcon className="h-6 w-6 mr-3 text-primary"/>
            Step 3: Semester End Date
           </label>
           <Popover open={endDatePickerOpen} onOpenChange={setEndDatePickerOpen}>
              <PopoverTrigger>
                  <button type="button" className="focusable-input mt-1 flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-left font-normal shadow-sm hover:bg-accent focus:outline-none">
                      <span>{endDate ? format(endDate, 'MMMM d, yyyy') : 'Select an end date'}</span>
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                  </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                  <CalendarWithClose
                      selected={endDate}
                      onSelect={(date) => date && setEndDate(date)}
                      disabled={(date) => isBefore(date, startDate)}
                  />
              </PopoverContent>
          </Popover>
        </div>

        <div>
          {error && <p className="text-sm text-destructive text-center mb-4">{error}</p>}
          <button
            type="submit"
            disabled={!isFormValid}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
          >
            Calculate My Attendance
          </button>
        </div>
      </form>
    </div>
  );
};

export default SetupScreen;
