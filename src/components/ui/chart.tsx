
import React from 'react';
import { ResponsiveContainer as RechartsChartContainer, Tooltip as RechartsTooltip, TooltipProps } from 'recharts';
import { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import { cn } from '../../lib/utils';

export type ChartConfig = {
  [key in string]: {
    label?: React.ReactNode;
    color?: string;
    icon?: React.ComponentType;
  };
};

type ChartContextProps = {
  config: ChartConfig;
};

const ChartContext = React.createContext<ChartContextProps | null>(null);

function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) {
    throw new Error("useChart must be used within a <ChartContainer>");
  }
  return context;
}

const ChartContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & {
    config: ChartConfig;
    children: React.ComponentProps<typeof RechartsChartContainer>["children"];
  }
>(({ config, children, className, ...props }, ref) => {
  const chartContextValue = React.useMemo(() => ({ config }), [config]);

  return (
    <ChartContext.Provider value={chartContextValue}>
      <div ref={ref} className={cn("flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line]:stroke-border/50 [&_.recharts-wrapper:focus]:outline-none [&_.recharts-surface:focus]:outline-none [&_svg:focus]:outline-none", className)} {...props}>
        <RechartsChartContainer width="100%" height="100%" tabIndex={-1}>
          {children}
        </RechartsChartContainer>
      </div>
    </ChartContext.Provider>
  );
});
ChartContainer.displayName = "ChartContainer";

const ChartTooltip = RechartsTooltip;

const ChartTooltipContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<"div"> & TooltipProps<ValueType, NameType> & { unit?: string }
>(({ active, payload, label, className, unit, ...props }, ref) => {
  const { config } = useChart();

  if (!active || !payload || payload.length === 0) {
    return null;
  }
  
  const filteredPayload = payload.filter(item => item.value !== null && item.value !== undefined);
  if (filteredPayload.length === 0) {
      return null;
  }

  return (
    <div
      ref={ref}
      className={cn(
        "grid min-w-[8rem] items-start gap-1.5 rounded-lg bg-popover p-2.5 text-xs shadow-xl border-none",
        className
      )}
      {...props}
    >
      <div className="grid gap-1.5">
        {label ? <p className="font-semibold text-popover-foreground">{label}</p> : null}
        {filteredPayload.map((item, i) => {
            const key = `${item.dataKey}`;
            const chartConfig = config[key];
            if (!chartConfig) return null;

            const color = chartConfig.color;
            const name = chartConfig.label || item.name;
            const value = item.value as number;

            return (
                <div key={i} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                        {color && <div className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />}
                        <p className="truncate text-muted-foreground">{name}</p>
                    </div>
                    <p className="font-medium text-right text-popover-foreground">
                        {`${value % 1 !== 0 ? value.toFixed(1) : value}${unit || ''}`}
                    </p>
                </div>
            )
        })}
      </div>
    </div>
  );
});
ChartTooltipContent.displayName = "ChartTooltipContent";

export { ChartContainer, ChartTooltip, ChartTooltipContent };