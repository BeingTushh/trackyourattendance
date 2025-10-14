import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PopoverContextType {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const PopoverContext = createContext<PopoverContextType | undefined>(undefined);

interface PopoverProps {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const Popover: React.FC<PopoverProps> = ({ children, open, onOpenChange }) => {
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                onOpenChange(false);
            }
        };

        if (open) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [open, onOpenChange]);

    return (
        <PopoverContext.Provider value={{ open, onOpenChange }}>
            <div ref={popoverRef} className="relative">{children}</div>
        </PopoverContext.Provider>
    );
};

export const PopoverTrigger: React.FC<{children: React.ReactNode, asChild?: boolean}> = ({ children }) => {
    const context = useContext(PopoverContext);
    if (!context) {
        throw new Error('PopoverTrigger must be used within a Popover');
    }
    const { open, onOpenChange } = context;

    const child = React.Children.only(children) as React.ReactElement<any>;
    
    return React.cloneElement(child, {
        onClick: (e: React.MouseEvent) => {
            onOpenChange(!open);
            if (child.props.onClick) {
                child.props.onClick(e);
            }
        },
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
    });
};

export const PopoverContent: React.FC<{
    children: React.ReactNode, 
    className?: string,
    align?: 'start' | 'center' | 'end',
    side?: 'top' | 'bottom' | 'left' | 'right'
}> = ({ children, className, align = 'start', side = 'bottom' }) => {
    const context = useContext(PopoverContext);
    if (!context) {
        throw new Error('PopoverContent must be used within a Popover');
    }
    const { open } = context;
    
    // Calculate positioning based on align and side props
    const getPositionClasses = () => {
        const baseClasses = "absolute z-50 bg-popover rounded-md shadow-lg";
        
        // Vertical positioning
        const verticalClasses = side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2';
        
        // Horizontal positioning
        let horizontalClasses = '';
        if (align === 'start') {
            horizontalClasses = 'left-0';
        } else if (align === 'end') {
            horizontalClasses = 'right-0';
        } else { // center
            horizontalClasses = 'left-1/2 transform -translate-x-1/2';
        }
        
        return `${baseClasses} ${verticalClasses} ${horizontalClasses}`;
    };
    
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0, y: side === 'top' ? 5 : -5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: side === 'top' ? 5 : -5, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    role="dialog"
                    className={`${getPositionClasses()} ${className || ''}`}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
};