
import { useState, useEffect, RefObject } from 'react';
import { useMotionValue, useSpring } from 'framer-motion';

const springConfig = { damping: 25, stiffness: 300, mass: 0.5 };

/**
 * A hook to manage tooltip position based on cursor, ensuring it stays within container boundaries.
 * @param tooltipWidth - The width of the tooltip element.
 * @param tooltipHeight - The approximate height of the tooltip element.
 * @param margin - The gap between the cursor and the tooltip.
 * @param containerRef - Optional reference to the container element to constrain the tooltip within.
 * @returns An object with motion values for position, the CSS transform string, and the mouse move handler.
 */
export const useTooltipPosition = (
  tooltipWidth: number, 
  tooltipHeight: number, 
  margin: number = 20,
  containerRef?: RefObject<HTMLElement>
) => {
  const [transform, setTransform] = useState(`translate(${margin}px, ${margin}px)`);
  
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, springConfig);
  const springY = useSpring(mouseY, springConfig);

  // Update position when tooltipHeight changes
  useEffect(() => {
    // Force recalculation of position when tooltip size changes
    if (mouseX.get() !== 0 || mouseY.get() !== 0) {
      updatePosition(mouseX.get(), mouseY.get());
    }
  }, [tooltipHeight, tooltipWidth]);

  const updatePosition = (cursorX: number, cursorY: number, dayLabel?: string) => {
    let xOffset = margin;
    let yOffset = margin;
    
    // Get container dimensions if containerRef is provided
    let containerWidth = 0;
    let containerHeight = 0;
    
    if (containerRef?.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      containerWidth = containerRect.width;
      containerHeight = containerRect.height;
    } else {
      // Fallback to parent element dimensions
      const target = document.activeElement;
      if (target instanceof HTMLElement) {
        const parentElement = target.closest('svg');
        if (parentElement) {
          containerWidth = parentElement.clientWidth;
          containerHeight = parentElement.clientHeight;
        }
      }
    }
    
    // If we couldn't determine container dimensions, use reasonable defaults
    if (containerWidth === 0) containerWidth = 600;
    if (containerHeight === 0) containerHeight = 300;
    
    // Calculate relative position in the container (0-1)  
    const relativeX = cursorX / containerWidth;
    
    // Force flip for right side days (Thu, Fri, Sat) or when cursor is in the right half
    const forceFlip = dayLabel && ['Thu', 'Fri', 'Sat'].includes(dayLabel) || relativeX > 0.5;
    
    // If it's a right side day or cursor is in right half, flip to the left
    if (forceFlip) {
      xOffset = -tooltipWidth - margin;
    } else if (cursorX + tooltipWidth + margin > containerWidth) {
      // Otherwise, only flip if it would overflow
      xOffset = -tooltipWidth - margin;
    }
    
    // Check left boundary (only if it's flipped). If it still overflows, reset to the right.
    if (cursorX + xOffset < 0) {
      // Only reset if not a forced flip day
      if (!forceFlip) {
        xOffset = margin;
        // If it still overflows on the right after resetting, constrain it to the right edge
        if (cursorX + tooltipWidth + margin > containerWidth) {
          xOffset = containerWidth - cursorX - tooltipWidth;
        }
      } else {
        // For forced flip days, just ensure it doesn't go off-screen
        xOffset = -cursorX;
      }
    }

    // Check bottom boundary. If tooltip overflows, flip it above the cursor.
    if (cursorY + tooltipHeight + margin > containerHeight) {
      yOffset = -tooltipHeight - margin;
    }
    // Check top boundary (only if it's flipped). If it still overflows, reset below.
    if (cursorY + yOffset < 0) {
      yOffset = margin;
      // If it still overflows on the bottom after resetting, constrain it to the bottom edge
      if (cursorY + tooltipHeight + margin > containerHeight) {
        yOffset = containerHeight - cursorY - tooltipHeight;
      }
    }

    setTransform(`translate(${xOffset}px, ${yOffset}px)`);
  };

  const handleMouseMove = (e: React.MouseEvent, dayLabel?: string) => {
    // Get the target element and its position relative to the viewport
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    
    // Calculate cursor position relative to the SVG element
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;

    mouseX.set(cursorX);
    mouseY.set(cursorY);
    
    updatePosition(cursorX, cursorY, dayLabel);
  };

  return {
    springX,
    springY,
    transform,
    handleMouseMove,
  };
};
