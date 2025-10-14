

import React from 'react';
import { cn } from '../../lib/utils';

export const Card: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={cn("bg-gradient-to-b from-card to-muted/20 dark:from-card dark:to-black/20 text-card-foreground rounded-xl shadow", className)}>
        {children}
    </div>
);

export const CardHeader: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => <div className={cn("p-6 flex flex-row items-center justify-between space-y-0 pb-2", className)}>{children}</div>;

export const CardTitle: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => <h3 className={cn("text-lg font-semibold", className)}>{children}</h3>;

export const CardContent: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => <div className={cn("p-6 pt-0", className)}>{children}</div>;

export const CardDescription: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => <p className={cn("text-xs text-muted-foreground", className)}>{children}</p>;

export const CardFooter: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => <div className={cn("p-6 pt-0", className)}>{children}</div>;