
import React from 'react';
import { motion, MotionStyle } from 'framer-motion';

export interface TooltipPayload {
    name: string;
    value: number | null;
    color: string;
    unit?: string;
}

interface ChartTooltipProps {
    label: string;
    payload: TooltipPayload[];
    style: MotionStyle;
}

const ChartTooltip: React.FC<ChartTooltipProps> = ({ label, payload, style }) => {
    if (!payload || payload.length === 0) {
        return null;
    }

    const formatValue = (item: TooltipPayload) => {
        if (typeof item.value !== 'number') return 'N/A';
        const formattedValue = item.value % 1 === 0 ? item.value.toString() : item.value.toFixed(1);
        return `${formattedValue}${item.unit || ''}`;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={style}
            className="p-3 bg-popover text-popover-foreground rounded-lg shadow-xl text-sm w-48 z-50"
        >
            <p className="font-bold mb-2 text-base text-center">{label}</p>
            <div className="space-y-1.5">
                {payload.map((item, index) => (
                    <div key={index} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                            <span className="truncate" title={item.name}>{item.name}</span>
                        </div>
                        <span className="font-semibold shrink-0">{formatValue(item)}</span>
                    </div>
                ))}
            </div>
        </motion.div>
    );
};

export default ChartTooltip;