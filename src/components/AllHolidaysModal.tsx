

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { attendanceService } from '../services/attendanceService';
import type { CustomHoliday } from '../types';
import { format } from 'date-fns';
import { LoadingSpinner, XMarkIcon, CalendarDaysIcon } from './icons/Icons';

interface AllHolidaysModalProps {
    onClose: () => void;
    startDate: Date;
    endDate: Date;
    customHolidays: CustomHoliday[];
    deletedDefaultHolidays: string[];
    includeHolidays: boolean;
}

type HolidaysByMonth = {
    [monthYear: string]: { date: Date; reason: string; isCustom?: boolean }[];
};

const AllHolidaysModal: React.FC<AllHolidaysModalProps> = ({
    onClose,
    startDate,
    endDate,
    customHolidays,
    deletedDefaultHolidays,
    includeHolidays,
}) => {
    const [holidays, setHolidays] = useState<HolidaysByMonth | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    useEffect(() => {
        try {
            // Use today's date if it's after the start date to only show future holidays
            const calculationStartDate = new Date() > startDate ? new Date() : startDate;
            const allHolidays = attendanceService.getAllHolidaysInRange(
                calculationStartDate,
                endDate,
                customHolidays,
                deletedDefaultHolidays,
                includeHolidays
            );
            setHolidays(allHolidays);
        } catch (e) {
            console.error("Failed to calculate all holidays:", e);
        } finally {
            setIsLoading(false);
        }
    }, [startDate, endDate, customHolidays, deletedDefaultHolidays, includeHolidays]);

    const orderedMonths = useMemo(() => {
        if (!holidays) return [];
        return Object.keys(holidays).sort((a, b) => {
            // Correctly parse 'Month YYYY' string for reliable sorting
            const dateA = new Date(a);
            const dateB = new Date(b);
            return dateA.getTime() - dateB.getTime();
        });
    }, [holidays]);

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur z-50 flex items-center justify-center p-4">
            <div ref={modalRef} className="bg-card text-card-foreground rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-lg flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold flex items-center gap-3">
                        <CalendarDaysIcon className="h-6 w-6 text-primary"/>
                        Semester Holidays
                    </h3>
                    <button onClick={onClose} className="p-2 -mr-2 rounded-full text-muted-foreground hover:bg-accent">
                        <XMarkIcon className="h-5 w-5" />
                    </button>
                </div>
                
                <div className="flex-grow overflow-y-auto max-h-[70vh] pr-4 -mr-4">
                    {isLoading ? (
                        <div className="flex justify-center items-center h-48">
                            <LoadingSpinner className="h-8 w-8 text-primary"/>
                        </div>
                    ) : holidays && orderedMonths.length > 0 ? (
                        <div className="space-y-6">
                            {orderedMonths.map(monthYear => (
                                <div key={monthYear}>
                                    <h4 className="text-lg font-semibold text-foreground mb-3 sticky top-0 bg-card/80 backdrop-blur-sm py-2 -my-2">{monthYear}</h4>
                                    <ul className="space-y-2 mt-2">
                                        {holidays[monthYear].map((holiday, index) => (
                                            <li key={`${holiday.date.toISOString()}-${index}`} className="flex justify-between items-center p-2 rounded-md bg-background/50">
                                                <span className="font-medium text-foreground text-sm">{holiday.reason}</span>
                                                <span className="text-sm text-muted-foreground">{format(holiday.date, 'EEE, dd MMM')}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    ) : (
                         <p className="text-center text-muted-foreground py-10">No upcoming holidays found in the semester.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AllHolidaysModal;