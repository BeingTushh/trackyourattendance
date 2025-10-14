

import React, { useState, useMemo, useContext } from 'react';
import type { Timetable } from '../types';
import { BriefcaseIcon, CheckIcon, CalendarIcon } from './icons/Icons';
import { IconRefresh } from '@tabler/icons-react';
import { Popover, PopoverContent, PopoverTrigger, PopoverContext } from './ui/Popover';
import { Calendar } from './ui/calendar';
import { format, isBefore } from 'date-fns';


const dayKeys: (keyof Timetable)[] = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

interface EditTimetablePageProps {
  timetable: Timetable;
  startDate: Date;
  endDate: Date;
  onSave: (newTimetable: Timetable, newStartDate: Date, newEndDate: Date, resetLogs: boolean) => void;
  onCancel: () => void;
}

const EditTimetablePage: React.FC<EditTimetablePageProps> = ({ 
    timetable: initialTimetable, startDate: initialStartDate, endDate: initialEndDate, onSave, onCancel 
}) => {
  const [timetable, setTimetable] = useState<Timetable>(initialTimetable);
  const [startDate, setStartDate] = useState<Date>(initialStartDate);
  const [endDate, setEndDate] = useState<Date>(initialEndDate);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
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
  
  const isTimetableSet = useMemo(() => Object.values(timetable).reduce((sum, count) => sum + count, 0) > 0, [timetable]);
  
  const handleSave = (reset: boolean) => {
    if (isBefore(endDate, startDate)) {
        setError("End date cannot be before the start date.");
        return;
    }
    setError(null);
    onSave(timetable, startDate, endDate, reset);
  };
  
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
    <div className="max-w-4xl mx-auto">
        <div className="mb-6">
            
        </div>
        
        <div className="space-y-8 bg-gradient-to-b from-card to-muted/20 dark:from-card dark:to-black/20 text-card-foreground p-6 rounded-xl shadow-md">
            <div>
                <h3 className="text-xl font-bold mb-2 flex items-center gap-3">
                  <BriefcaseIcon className="h-6 w-6 text-primary"/>
                  Weekly Schedule
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {dayKeys.map((day) => (
                      <div key={day}>
                          <label htmlFor={`edit-${day}`} className="block text-sm font-medium text-muted-foreground capitalize">{day}</label>
                          <input
                              type="number"
                              id={`edit-${day}`}
                              name={day}
                              value={timetable[day] === 0 ? '' : timetable[day]}
                              onChange={(e) => handleTimetableChange(day, e.target.value)}
                              min="0"
                              className="focusable-input mt-1 block w-full px-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                              placeholder="e.g., 4"
                          />
                      </div>
                  ))}
                </div>
            </div>

            <div className="space-y-4">
               <h3 className="text-xl font-bold mb-2 flex items-center gap-3">
                  <CalendarIcon className="h-6 w-6 text-primary"/>
                  Semester Dates
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                     <div>
                       <label className="block text-sm font-medium text-foreground mb-1">
                        Start Date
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
                       <label className="block text-sm font-medium text-foreground mb-1">
                        End Date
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
                </div>
            </div>

             <div className="space-y-4">
                <h3 className="text-xl font-bold mb-2 flex items-center gap-3">Save Options</h3>
                {error && <p className="text-sm text-destructive text-center mb-4">{error}</p>}
                <div>
                    <h4 className="font-semibold text-foreground">Save & Continue</h4>
                    <p className="text-sm text-muted-foreground">Updates the schedule but keeps all your past attendance logs. Good for minor corrections.</p>
                    <button 
                        onClick={() => handleSave(false)}
                        disabled={!isTimetableSet || isConfirmingReset}
                        className="mt-2 w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed">
                        <CheckIcon className="h-4 w-4"/>
                        Save & Continue
                    </button>
                </div>
                
                {!isConfirmingReset ? (
                    <div>
                        <h4 className="font-semibold text-foreground">Save & Start Fresh</h4>
                        <p className="text-sm text-muted-foreground">Updates the schedule and clears all your attendance logs. Use this for a new semester.</p>
                         <button 
                            onClick={() => setIsConfirmingReset(true)}
                            disabled={!isTimetableSet}
                            className="mt-2 w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed">
                            <IconRefresh className="h-4 w-4"/>
                            Save & Start Fresh
                        </button>
                    </div>
                ) : (
                    <div className="bg-destructive/10 p-4 rounded-lg">
                        <h4 className="font-semibold text-destructive">Confirm Reset</h4>
                        <p className="text-sm text-destructive/90 mb-3">Are you sure? All existing attendance logs will be permanently deleted.</p>
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={() => handleSave(true)}
                                className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-destructive text-primary-foreground hover:bg-destructive/90 transition-colors">
                                <IconRefresh className="h-4 w-4"/>
                                Yes, Reset Data
                            </button>
                            <button 
                                onClick={() => setIsConfirmingReset(false)}
                                className="w-full sm:w-auto px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>

        <div className="mt-8 py-4 flex justify-end">
            <button
                onClick={onCancel}
                className="px-6 py-1.5 rounded-md text-sm font-semibold bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
            >
                Cancel
            </button>
        </div>
    </div>
  );
};

export default EditTimetablePage;