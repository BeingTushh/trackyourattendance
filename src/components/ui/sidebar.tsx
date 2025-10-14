
import { cn } from "../../lib/utils";
import React, { useState, createContext, useContext, ReactNode } from "react";
import { AnimatePresence, motion, ForwardRefComponent, HTMLMotionProps } from "framer-motion";
import { IconMenu2, IconX } from "@tabler/icons-react";

const MotionDiv: ForwardRefComponent<HTMLDivElement, HTMLMotionProps<"div">> = motion.div;
const MotionSpan: ForwardRefComponent<HTMLSpanElement, HTMLMotionProps<"span">> = motion.span;

interface Links {
  label: string;
  href: string;
  icon: React.JSX.Element | React.ReactNode;
}

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
}

export const SidebarContext = createContext<SidebarContextProps | undefined>(
  undefined
);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  animate = true,
}: {
  children: React.ReactNode;
  animate?: boolean;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({
  children,
  animate,
}: {
  children: React.ReactNode;
  animate?: boolean;
}) => {
  return (
    <SidebarProvider animate={animate}>
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (props: React.ComponentProps<typeof motion.div>) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar {...props} />
    </>
  );
};

export const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen, animate } = useSidebar();

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-20 hidden md:block"
            onClick={() => setOpen(false)}
          />
        )}
      </AnimatePresence>
      <MotionDiv
        className={cn(
          "group h-full hidden md:block bg-background fixed left-0 top-0 z-30 border-r border-border shadow-lg transition-[width] duration-300 ease-in-out",
          open ? "w-[280px]" : "w-[70px]",
          className
        )}
        {...props}
      >
        <div className="relative h-full px-2 py-4 flex flex-col">
          <div className="absolute right-0 top-0 h-full w-px bg-gradient-to-b from-transparent via-border to-transparent" />
          <button 
            onClick={() => setOpen(!open)} 
            className={cn(
              "absolute top-4 z-10 flex items-center justify-center",
              "w-12 h-12 rounded-lg text-sidebar-foreground",
              "hover:bg-sidebar-accent/50 transition-all duration-300",
              open ? "left-4" : "left-1/2 -translate-x-1/2"
            )}
          >
            {open ? <IconX size={18} /> : <IconMenu2 size={18} />}
          </button>
          <>{children}</>
        </div>
      </MotionDiv>
    </>
  );
};

export const MobileSidebar = ({ className, children }: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen } = useSidebar();
  return (
    <>
      <div
        className={cn(
          "h-14 px-4 py-4 flex flex-row md:hidden items-center justify-between bg-background border-b border-border w-full"
        )}
      >
        <div className="flex justify-start items-center gap-2">
            <LeafIcon className="h-6 w-6"/>
            <span className="font-semibold text-sm">Attendance Tracker</span>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="p-2 -mr-2 rounded-md text-muted-foreground hover:bg-accent z-20"
        >
          <IconMenu2 />
        </button>
      </div>
      <AnimatePresence>
        {open && [
              <motion.div
                key="sidebar-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/30 z-40"
                onClick={() => setOpen(false)}
              />,
              <motion.div
                key="sidebar-content"
                initial={{ x: "-100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "-100%", opacity: 0 }}
                transition={{
                  duration: 0.5,
                  ease: "easeInOut",
                }}
                className={cn(
                  "fixed h-full w-4/5 max-w-sm inset-y-0 left-0 bg-background py-6 z-[60] flex flex-col justify-between",
                  className
                )}
              >
                <div className="flex flex-col h-full">
                  <button
                      className="absolute left-4 top-4 z-[70] text-foreground p-2 rounded-lg hover:bg-accent transition-all duration-300"
                      onClick={() => setOpen(!open)}
                  >
                      <IconX />
                  </button>
                  <>{children}</>
                </div>
              </motion.div>
          ]}
      </AnimatePresence>
    </>
  );
};


interface SidebarLinkProps {
  link: Links;
  className?: string;
  active?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  navigate?: (path: string) => void;
  [key: string]: any;
}

export const SidebarLink = ({
  link,
  className,
  active,
  onClick,
  navigate,
  ...props
}: SidebarLinkProps) => {
  const { open, setOpen } = useSidebar();
  
  const content = (
      <>
        <div className="transition-all duration-300">
      {link.icon}
  </div>
  <MotionSpan
    className={cn(
      "text-sm transition-all duration-300 whitespace-pre ml-4",
      open ? "md:opacity-100 md:w-auto md:ml-4" : "md:opacity-0 md:w-0 md:ml-0 overflow-hidden"
    )}
  >
          {link.label}
        </MotionSpan>
      </>
  );

  const commonClasses = cn(
    "flex items-center transition-colors",
    "cursor-pointer",
    "px-6 py-3 w-full justify-start rounded-md",
    "md:rounded-lg",
    open ? "md:w-full md:px-4 md:justify-start" : "md:w-12 md:h-12 md:justify-center md:px-0",
    active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/50",
    className
  );
  
  const handleClick: React.MouseEventHandler<HTMLButtonElement | HTMLAnchorElement> = (e) => {
    if (onClick) {
      onClick(e);
    } else if (navigate && link.href !== '#') {
      e.preventDefault();
      navigate(link.href);
    }

    if (open) {
      setOpen(false);
    }
  };

  if (onClick) {
      return (
          <button onClick={handleClick} className={commonClasses} {...props}>
              {content}
          </button>
      )
  }

  return (
    <a href={link.href} onClick={handleClick} className={commonClasses} {...props}>
        {content}
    </a>
  );
};

export const LeafIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 256 256"
        {...props}
    >
        <path d="M215.1,207.1a8.1,8.1,0,0,1-11.4,1.4l-31.9-22.8a8.3,8.3,0,0,1-3.2-6.5,8,8,0,0,1,6.5-7.9l32-8.1a7.9,7.9,0,0,1,9.8,6.8L224,202.9A8.1,8.1,0,0,1,215.1,207.1Z" fill='currentColor'></path>
        <path d="M112.5,135.5a8.1,8.1,0,0,1-7.8-9.8L130,37.1a8,8,0,0,1,15.8,2.7l-26,90.2A8.1,8.1,0,0,1,112.5,135.5Z" fill='currentColor'></path>
        <path d="M174.6,134.1a8,8,0,0,1-5.1-14.7l46.2-34.6a8,8,0,0,1,10.2,12.6l-46.2,34.6A8.1,8.1,0,0,1,174.6,134.1Z" fill='currentColor'></path>
        <path d="M92.3,212.9a8.1,8.1,0,0,1-6.1-2.5,8,8,0,0,1-1.4-11.4l34.4-46.2a8,8,0,0,1,12.6,10.2l-34.4,46.2A8.1,8.1,0,0,1,92.3,212.9Z" fill='currentColor'></path>
    </svg>
);
