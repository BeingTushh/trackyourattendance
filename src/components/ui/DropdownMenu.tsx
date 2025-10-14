
import React, { useContext } from 'react';
import { Popover, PopoverTrigger, PopoverContent, PopoverContext } from './Popover';
import { cn } from '../../lib/utils';
import { SidebarContext } from './sidebar';

interface DropdownMenuProps {
    children: React.ReactNode;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

// Main container
export const DropdownMenu: React.FC<DropdownMenuProps> = ({ children, open, onOpenChange }) => (
    <Popover open={open} onOpenChange={onOpenChange}>{children}</Popover>
);


// Trigger
export const DropdownMenuTrigger: React.FC<{ children: React.ReactNode, asChild?: boolean }> = ({ children }) => (
    <PopoverTrigger>{children}</PopoverTrigger>
);

// Content
export const DropdownMenuContent: React.FC<{ 
    children: React.ReactNode, 
    className?: string,
    align?: 'start' | 'center' | 'end',
    side?: 'top' | 'bottom' | 'left' | 'right'
}> = ({ children, className, align = 'end', side = 'bottom' }) => (
    <PopoverContent className={cn("w-56 p-1.5", className)} align={align} side={side}>
        {children}
    </PopoverContent>
);

// Item
interface DropdownMenuItemProps extends React.ComponentPropsWithoutRef<'button'> {
    destructive?: boolean;
}
export const DropdownMenuItem = React.forwardRef<HTMLButtonElement, DropdownMenuItemProps>(
    ({ className, children, destructive, ...props }, ref) => {
        const popover = useContext(PopoverContext);
        if(!popover) throw new Error("DropdownMenuItem must be used within a Popover context");
        const { onOpenChange } = popover;
        const sidebar = useContext(SidebarContext);
        
        return (
            <button
                ref={ref}
                onClick={(e) => {
                    if (props.onClick) props.onClick(e);
                    onOpenChange(false);
                    if (sidebar?.open) {
                        sidebar.setOpen(false);
                    }
                }}
                className={cn(
                    "w-full text-left px-2 py-1.5 text-sm rounded-md transition-colors flex items-center gap-2",
                    destructive 
                        ? "text-destructive hover:bg-destructive/10" 
                        : "hover:bg-accent",
                    "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background",
                    className
                )}
                {...props}
            >
                {children}
            </button>
        )
    }
);
DropdownMenuItem.displayName = "DropdownMenuItem";

// Separator
export const DropdownMenuSeparator: React.FC<{ className?: string }> = ({ className }) => (
    <div className={cn("h-px bg-border my-1.5 -mx-1.5", className)} />
);

// Label
export const DropdownMenuLabel: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={cn("px-2 py-1.5 text-xs font-semibold text-muted-foreground", className)}>
        {children}
    </div>
);
