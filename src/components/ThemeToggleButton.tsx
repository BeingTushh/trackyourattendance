import React, { useId } from "react";
import { MoonIcon, SunIcon } from "./icons/Icons";
import Switch from "./ui/Switch";
import { cn } from "../lib/utils";

interface ThemeToggleButtonProps {
  theme: "light" | "dark";
  toggleTheme: () => void;
}

const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  theme,
  toggleTheme,
}) => {
  const id = useId();
  const checked = theme === 'dark';

  return (
    <div>
      <div className="relative inline-grid h-9 w-[74px] grid-cols-[1fr_1fr] items-center text-sm font-medium">
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={toggleTheme}
          className="peer data-[state=unchecked]:bg-input/50 absolute inset-0 h-[inherit] w-auto [&>span]:z-10 [&>span]:h-full [&>span]:w-1/2 [&>span]:transition-transform [&>span]:duration-300 [&>span]:ease-[cubic-bezier(0.16,1,0.3,1)] [&>span]:data-[state=checked]:translate-x-full"
        />
        <span className="pointer-events-none relative z-20 flex items-center justify-center text-center">
          <SunIcon
            className={cn(
              "h-4 w-4 transition-colors",
              !checked ? "text-foreground" : "text-muted-foreground"
            )}
          />
        </span>
        <span className="pointer-events-none relative z-20 flex items-center justify-center text-center">
          <MoonIcon
            className={cn(
              "h-4 w-4 transition-colors",
              checked ? "text-foreground" : "text-muted-foreground"
            )}
          />
        </span>
      </div>
      <label htmlFor={id} className="sr-only">
        Toggle theme
      </label>
    </div>
  );
};

export default ThemeToggleButton;
