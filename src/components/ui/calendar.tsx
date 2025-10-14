import React, { useState } from 'react';
import { format, addMonths, endOfMonth, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, getYear, getMonth } from 'date-fns';
import { ChevronLeftIcon, ChevronRightIcon } from '../icons/Icons';

type CalendarProps = {
    mode?: "single";
    selected?: Date;
    onSelect?: (date: Date | undefined) => void;
    className?: string;
    captionLayout?: "dropdown";
    fromYear?: number;
    toYear?: number;
    disabled?: (date: Date) => boolean;
};

export const Calendar: React.FC<CalendarProps> = ({
    mode = "single",
    selected,
    onSelect,
    className,
    captionLayout,
    fromYear = getYear(new Date()) - 100,
    toYear = getYear(new Date()) + 1,
    disabled,
}) => {
    const [currentMonth, setCurrentMonth] = useState(selected || new Date());

    const startOfMonthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const start = new Date(startOfMonthDate);
    start.setDate(start.getDate() - start.getDay()); // Assumes week starts on Sunday

    const end = endOfWeek(endOfMonth(currentMonth));
    const days = eachDayOfInterval({ start, end });
    const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    const years = Array.from({ length: toYear - fromYear + 1 }, (_, i) => fromYear + i).reverse();
    const months = Array.from({ length: 12 }, (_, i) => format(new Date(2000, i, 1), 'MMMM'));

    const handlePrevMonth = () => setCurrentMonth(addMonths(currentMonth, -1));
    const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newDate = new Date(currentMonth);
        newDate.setFullYear(parseInt(e.target.value, 10));
        setCurrentMonth(newDate);
    };
    const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newDate = new Date(currentMonth);
        newDate.setMonth(parseInt(e.target.value, 10));
        setCurrentMonth(newDate);
    };

    return (
        <div className={`p-3 bg-card rounded-md border ${className}`}>
            <div className="flex justify-between items-center mb-4">
                {captionLayout === "dropdown" ? (
                    <div className="flex gap-2 flex-grow">
                        <select
                            value={getMonth(currentMonth)}
                            onChange={handleMonthChange}
                            className="bg-input border border-border rounded-md px-2 py-1 text-sm focus:ring-ring focus:outline-none w-full"
                        >
                            {months.map((month, index) => (
                                <option key={month} value={index}>{month}</option>
                            ))}
                        </select>
                        <select
                            value={getYear(currentMonth)}
                            onChange={handleYearChange}
                            className="bg-input border border-border rounded-md px-2 py-1 text-sm focus:ring-ring focus:outline-none w-full"
                        >
                            {years.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>
                ) : (
                    <h2 className="text-lg font-semibold">{format(currentMonth, 'MMMM yyyy')}</h2>
                )}
                <div className="flex items-center space-x-1 ml-4 flex-shrink-0">
                    <button type="button" onClick={handlePrevMonth} className="p-1 rounded-md hover:bg-accent"><ChevronLeftIcon className="h-5 w-5" /></button>
                    <button type="button" onClick={handleNextMonth} className="p-1 rounded-md hover:bg-accent"><ChevronRightIcon className="h-5 w-5" /></button>
                </div>
            </div>
            <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
                {weekdays.map(day => (
                    <div key={day} className="w-9 h-9 flex items-center justify-center font-medium text-muted-foreground">{day}</div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
                {days.map((day, index) => (
                    <button
                        key={index}
                        type="button"
                        onClick={() => onSelect?.(day)}
                        disabled={disabled?.(day)}
                        className={`w-9 h-9 flex items-center justify-center rounded-md transition-colors
                            ${!isSameMonth(day, currentMonth) ? 'text-muted-foreground opacity-50 hover:bg-transparent' : 'hover:bg-accent'}
                            ${selected && isSameDay(day, selected) ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}
                            ${isSameDay(day, new Date()) && !(selected && isSameDay(day, selected)) ? 'border border-border' : ''}
                            disabled:opacity-50 disabled:cursor-not-allowed
                        `}
                    >
                        {format(day, 'd')}
                    </button>
                ))}
            </div>
        </div>
    );
};