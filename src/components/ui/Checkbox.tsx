import React from 'react';
import { CheckIcon } from '../icons/Icons';

interface CheckboxProps {
  id: string;
  checked?: boolean;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  [key: string]: any;
}

const Checkbox: React.FC<CheckboxProps> = ({ checked, onChange, id, ...props }) => {
  return (
    <div className="relative flex items-center h-5 w-5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="peer absolute h-full w-full opacity-0 cursor-pointer"
        {...props}
      />
      <div
        aria-hidden="true"
        className="h-full w-full rounded-md border-2 border-border bg-transparent peer-focus:ring-2 peer-focus:ring-ring peer-focus:ring-offset-2 peer-focus:ring-offset-background transition-colors flex items-center justify-center peer-checked:bg-primary peer-checked:border-primary"
      >
        {checked && <CheckIcon className="h-3.5 w-3.5 text-primary-foreground" />}
      </div>
    </div>
  );
};

export default Checkbox;