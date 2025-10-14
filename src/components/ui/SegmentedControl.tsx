import React, { useState, useLayoutEffect, useRef } from 'react';
import { motion, TargetAndTransition } from 'framer-motion';

interface SegmentedControlProps {
  options: { label: string; value: string }[];
  value: string;
  onValueChange: (value: string) => void;
}

const SegmentedControl: React.FC<SegmentedControlProps> = ({ options, value, onValueChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [indicatorStyle, setIndicatorStyle] = useState<TargetAndTransition>({});

  useLayoutEffect(() => {
    const calculateIndicatorStyle = () => {
        const activeOptionElement = containerRef.current?.querySelector(`[data-value="${value}"]`) as HTMLElement | null;
        if (activeOptionElement && containerRef.current) {
            const containerRect = containerRef.current.getBoundingClientRect();
            const elementRect = activeOptionElement.getBoundingClientRect();
            setIndicatorStyle({
                left: elementRect.left - containerRect.left,
                width: elementRect.width,
                height: elementRect.height,
            });
        }
    }
    
    calculateIndicatorStyle();

    const resizeObserver = new ResizeObserver(calculateIndicatorStyle);
    if(containerRef.current) {
        resizeObserver.observe(containerRef.current);
    }

    return () => resizeObserver.disconnect();
  }, [value, options]);

  return (
    <div ref={containerRef} className="relative flex items-center bg-muted p-1 rounded-lg text-sm">
      {/* Animated indicator */}
      <motion.div
        className="absolute bg-background shadow-sm rounded-md"
        animate={indicatorStyle}
        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
      />
      {/* Buttons */}
      {options.map((option) => (
        <button
          key={option.value}
          data-value={option.value}
          onClick={() => onValueChange(option.value)}
          className={`relative px-3 py-1 rounded-md transition-colors z-10 whitespace-nowrap ${
            value === option.value ? 'text-foreground' : 'text-muted-foreground hover:text-foreground/80'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};

export default SegmentedControl;