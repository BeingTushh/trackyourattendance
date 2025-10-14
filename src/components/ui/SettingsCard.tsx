
import React from 'react';

export const SettingsCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="bg-gradient-to-b from-card to-muted/20 dark:from-card dark:to-black/20 text-card-foreground rounded-xl shadow-md overflow-hidden">
        {children}
    </div>
);

export const SettingsCardHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="p-6 flex items-center gap-4">
        {children}
    </div>
);

export const SettingsCardTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <h3 className="text-lg font-semibold">{children}</h3>
);

export const SettingsCardDescription: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <p className="text-sm text-muted-foreground mt-0.5">{children}</p>
);

// The left padding on content is calculated to align with the header text.
// Header padding (p-6 -> 1.5rem) + Icon width (w-5 -> 1.25rem) + Gap (gap-4 -> 1rem) = 3.75rem
export const SettingsCardContent: React.FC<{ children: React.ReactNode, className?: string }> = ({ children, className }) => (
    <div className={`pt-2 pb-6 pr-6 pl-[3.75rem] ${className}`}>
        {children}
    </div>
);
