import React, { useEffect, useState } from 'react';
import { XMarkIcon } from '../icons/Icons';

interface SheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children: React.ReactNode;
}

const Sheet: React.FC<SheetProps> = ({ open, onOpenChange, children }) => {
    
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onOpenChange(false);
            }
        };

        if (open) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [open, onOpenChange]);


    if (!open) {
        return null;
    }

    return (
        <div 
            className="fixed inset-0 z-40"
            aria-modal="true"
            role="dialog"
        >
            <div 
                onClick={() => onOpenChange(false)} 
                className="fixed inset-0 bg-black/60"
            />
            <div
                className="fixed top-0 left-0 h-full w-full max-w-xs bg-background p-4 shadow-lg"
            >
                <button
                    onClick={() => onOpenChange(false)}
                    className="absolute top-4 right-4 p-2 rounded-full text-muted-foreground hover:bg-accent"
                >
                    <XMarkIcon className="h-5 w-5" />
                    <span className="sr-only">Close</span>
                </button>
                <div className="h-full pt-8">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Sheet;