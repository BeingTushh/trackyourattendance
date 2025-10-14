

import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { AttendanceRecord } from '../types';
import { format } from 'date-fns';
import { XMarkIcon, PencilIcon } from './icons/Icons';
import { motion, AnimatePresence } from 'framer-motion';

interface AttendanceLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (attended: number, cancelled: number) => void;
  onClear: () => void;
  date: Date;
  scheduledClasses: number;
  record: AttendanceRecord | undefined;
}

const AttendanceLogModal: React.FC<AttendanceLogModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onClear,
  date,
  scheduledClasses,
  record,
}) => {
  const [attended, setAttended] = useState<string>('');
  const [cancelled, setCancelled] = useState<string>('');
  const [error, setError] = useState('');
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAttended(record?.attendedClasses?.toString() ?? '');
    setCancelled(record?.cancelledClasses?.toString() ?? '');
    setError('');
    setIsConfirmingClear(false);
  }, [record, date, isOpen]);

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

    if (isOpen) {
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isValid = useMemo(() => {
    const attendedNum = parseInt(attended, 10) || 0;
    const cancelledNum = parseInt(cancelled, 10) || 0;
    return attendedNum >= 0 && cancelledNum >= 0 && (attendedNum + cancelledNum) <= scheduledClasses;
  }, [attended, cancelled, scheduledClasses]);

  const handleSave = () => {
    if (!isValid) {
      setError('The sum of attended and cancelled classes cannot exceed scheduled classes.');
      return;
    }
    setError('');
    const attendedNum = parseInt(attended, 10) || 0;
    const cancelledNum = parseInt(cancelled, 10) || 0;
    onSave(attendedNum, cancelledNum);
    onClose();
  };

  const handleClear = () => {
    onClear();
    onClose();
  };
  
  const handleAttendedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttended(e.target.value);
  };
  
  const handleCancelledChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCancelled(e.target.value);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/60 backdrop-blur z-50 flex items-center justify-center p-4">
        <motion.div
            ref={modalRef}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-card text-card-foreground rounded-lg shadow-2xl p-6 sm:p-8 w-full max-w-sm"
        >
          <div className="flex justify-between items-start mb-4">
            <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                    <PencilIcon className="h-5 w-5 text-primary" />
                    Log Attendance
                </h3>
                <p className="text-sm text-muted-foreground">{format(date, 'EEEE, MMMM d')}</p>
            </div>
            <button onClick={onClose} className="p-2 -mr-2 rounded-full text-muted-foreground hover:bg-accent">
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="text-center bg-background/50 p-2 rounded-md">
                <p className="text-sm font-medium text-muted-foreground">Scheduled Classes</p>
                <p className="text-2xl font-bold text-foreground">{scheduledClasses}</p>
            </div>
            
            <div>
                <label htmlFor="attended-classes" className="block text-sm font-medium text-muted-foreground">
                    Classes Attended
                </label>
                <input
                    id="attended-classes"
                    type="number"
                    min="0"
                    max={scheduledClasses - (parseInt(cancelled, 10) || 0)}
                    value={attended}
                    onChange={handleAttendedChange}
                    className="focusable-input mt-1 block w-full px-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                    autoFocus
                />
            </div>

            <div>
                <label htmlFor="cancelled-classes" className="block text-sm font-medium text-muted-foreground">
                    Classes Cancelled
                </label>
                <input
                    id="cancelled-classes"
                    type="number"
                    min="0"
                    max={scheduledClasses - (parseInt(attended, 10) || 0)}
                    value={cancelled}
                    onChange={handleCancelledChange}
                    className="focusable-input mt-1 block w-full px-3 py-2 bg-background border border-input rounded-md shadow-sm placeholder-muted-foreground focus:outline-none sm:text-sm"
                />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <div className="mt-6 space-y-3">
             <button
                onClick={handleSave}
                disabled={!isValid || isConfirmingClear}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
             >
                Save Log
            </button>
            {!isConfirmingClear ? (
                 <div className="flex items-center gap-3">
                     <button
                        type="button"
                        onClick={onClose}
                        className="w-full px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                     >
                        Cancel
                    </button>
                     {record && (
                         <button
                            onClick={() => setIsConfirmingClear(true)}
                            className="w-full px-4 py-2 rounded-md text-sm font-medium bg-destructive text-white shadow-sm hover:bg-destructive/90 transition-colors"
                         >
                            Clear Log
                        </button>
                    )}
                 </div>
            ) : (
                <div className="bg-destructive/10 p-4 rounded-lg text-center">
                    <p className="text-sm font-medium text-destructive mb-3">Are you sure you want to clear this log?</p>
                    <div className="flex items-center justify-center gap-3">
                        <button
                            onClick={handleClear}
                            className="w-full sm:w-auto flex-grow px-4 py-2 rounded-md text-sm font-semibold bg-destructive text-white hover:bg-destructive/90 transition-colors"
                        >
                            Yes, Clear
                        </button>
                        <button
                            onClick={() => setIsConfirmingClear(false)}
                            className="w-full sm:w-auto flex-grow px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default AttendanceLogModal;