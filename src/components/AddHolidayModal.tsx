
import React, { useState, useRef, useEffect } from 'react';
import type { CustomHoliday } from '../types';
import { Calendar } from './ui/calendar';

const AddHolidayModal: React.FC<{
  onClose: () => void;
  onAddHoliday: (holiday: CustomHoliday) => void;
}> = ({ onClose, onAddHoliday }) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [error, setError] = useState('');
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !date) {
      setError('Please provide a name and a date.');
      return;
    }
    onAddHoliday({ name: name.trim(), date });
    onClose();
  };
  
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div ref={modalRef} className="bg-gradient-to-b from-card to-muted/30 dark:from-card dark:to-black/20 text-card-foreground rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-md">
        <h3 className="text-xl font-bold mb-6">Add Custom Holiday</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="holiday-name" className="block text-sm font-medium text-muted-foreground">Holiday Name</label>
            <input
              type="text"
              id="holiday-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block w-full px-3 py-2 bg-input border border-border rounded-md shadow-sm placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:text-sm"
              placeholder="e.g., College Fest"
              required
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="holiday-date" className="block text-sm font-medium text-muted-foreground mb-1">Date</label>
            <Calendar
              mode="single"
              selected={date || undefined}
              onSelect={(d) => setDate(d || null)}
              className="rounded-md border mt-1"
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <div className="flex justify-end space-x-3 pt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">Add Holiday</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddHolidayModal;
