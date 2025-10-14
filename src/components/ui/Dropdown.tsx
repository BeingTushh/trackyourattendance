
import React, { useContext, useState } from 'react';
import { Popover, PopoverTrigger, PopoverContent, PopoverContext } from './Popover';
import { ChevronDownIcon } from '../icons/Icons';

interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownProps {
  options: DropdownOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom' | 'left' | 'right';
}

const DropdownItem: React.FC<{
  children: React.ReactNode;
  onClick: () => void;
  isSelected: boolean;
}> = ({ children, onClick, isSelected }) => {
  const popover = useContext(PopoverContext);
  if (!popover) {
    throw new Error("DropdownItem must be used within a Popover context");
  }
  const { onOpenChange } = popover;

  const handleClick = () => {
    onClick();
    onOpenChange(false);
  };

  return (
    <button
      onClick={handleClick}
      className={`w-full text-left px-3 py-1.5 text-sm rounded-md transition-colors ${
        isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
      }`}
    >
      {children}
    </button>
  );
};

const Dropdown: React.FC<DropdownProps> = ({ options, value, onValueChange, className, align = 'start', side = 'bottom' }) => {
  const selectedOption = options.find(opt => opt.value === value);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <button
          type="button"
          className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-muted text-foreground text-sm focusable-input w-auto ${className}`}
        >
          <span className="truncate">{selectedOption ? selectedOption.label : "Select..."}</span>
          <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted-foreground ml-1" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-40 p-1" align={align} side={side}>
        {options.map(option => (
          <DropdownItem
            key={option.value}
            onClick={() => onValueChange(option.value)}
            isSelected={value === option.value}
          >
            {option.label}
          </DropdownItem>
        ))}
      </PopoverContent>
    </Popover>
  );
};

export default Dropdown;
