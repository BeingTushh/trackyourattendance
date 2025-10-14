import React from 'react';
import { cn } from '../../lib/utils';

interface BreadcrumbProps {
  pageName: string;
  className?: string;
}

const Breadcrumb: React.FC<BreadcrumbProps> = ({ pageName, className }) => {
  return (
    <div className={cn("flex items-center text-muted-foreground mb-1", className)}>
      <span className="font-medium">Attendance</span>
      <span className="mx-1.5">&gt;</span>
      <span className="text-foreground">{pageName}</span>
    </div>
  );
};

export default Breadcrumb;