
import React, { useState } from 'react';
import { SidebarBody, SidebarLink, useSidebar } from './ui/sidebar';
import { IconTerminal2, IconSettings, IconPencil, IconChartInfographic, IconUsers, IconLogout, IconSelector, IconCopy, IconCheck } from '@tabler/icons-react';
import { motion, ForwardRefComponent, HTMLMotionProps } from "framer-motion";
import { cn } from '../lib/utils';
import type { User } from '@supabase/gotrue-js';
import type { PublicProfile } from '../types';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from './ui/DropdownMenu';
import { UserIcon, IconLogin, AtSymbolIcon } from './icons/Icons';


const MotionSpan: ForwardRefComponent<HTMLSpanElement, HTMLMotionProps<"span">> = motion.span;

export const LeafIcon = (props: React.ComponentProps<'svg'>) => (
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


export const Logo = () => {
    const { open } = useSidebar();
  return (
    <a
      href="/dashboard"
      className={cn(
        "relative z-20 flex flex-col items-center justify-center py-1 text-sm font-normal text-sidebar-foreground",
        open ? "block" : "hidden md:hidden" // Hide completely when sidebar is collapsed
      )}
    >
        <div className="flex items-center space-x-2">
            <LeafIcon className="h-6 w-6 text-foreground" />
             <span className="font-medium whitespace-pre overflow-hidden transition-[width,opacity] duration-300">
                Attendance Tracker
             </span>
        </div>
      <span className="text-xs text-muted-foreground whitespace-pre">
        By Tushh
      </span>
    </a>
  );
};
export const LogoIcon = () => {
  return (
    <a
      href="/dashboard"
      className="relative z-20 flex items-center justify-center py-1 text-sm font-normal text-sidebar-foreground"
    >
      <LeafIcon className="h-6 w-6 text-foreground" />
    </a>
  );
};

type View = 'dashboard' | 'settings' | 'editTimetable' | 'analytics' | 'friends';

interface AppSidebarProps {
    activeView: View;
    user: User | null;
    profile: PublicProfile | null;
    onLogout: () => void;
    onLoginClick: () => void;
    navigate: (path: string) => void;
}

const AppSidebar: React.FC<AppSidebarProps> = ({ activeView, user, profile, onLogout, onLoginClick, navigate }) => {
    const { setOpen } = useSidebar();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [emailCopied, setEmailCopied] = useState(false);
    
    const handleSettingsClick = () => {
        navigate('/settings');
    };
    
    const handleLoginClick = () => {
        onLoginClick();
        setOpen(false);
    }
    
    const handleLogoutClick = () => {
        onLogout();
        setOpen(false);
    }

    return (
        <SidebarBody className="justify-between">
            <div className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
                 <div className="flex h-14 items-center justify-center shrink-0">
                    <Logo />
                </div>
                <div className="mt-8 flex flex-col gap-2">
                    <SidebarLink 
                        link={{ label: 'Dashboard', href: '/dashboard', icon: <IconTerminal2 className="h-5 w-5 shrink-0" /> }}
                        active={activeView === 'dashboard'} 
                        navigate={navigate}
                    />
                     <SidebarLink 
                        link={{ label: 'Analytics', href: '/analytics', icon: <IconChartInfographic className="h-5 w-5 shrink-0" /> }}
                        active={activeView === 'analytics'} 
                        navigate={navigate}
                    />
                    <SidebarLink
                        link={{ label: "Friends", href: "/friends", icon: <IconUsers className="h-5 w-5 shrink-0" />}}
                        active={activeView === 'friends'}
                        navigate={navigate}
                    />
                    <SidebarLink
                        link={{ label: "Edit Schedule", href: "/edit-schedule", icon: <IconPencil className="h-5 w-5 shrink-0" />}}
                        active={activeView === 'editTimetable'}
                        navigate={navigate}
                    />
                </div>
            </div>
            
            <div className="pb-2 mt-4 shrink-0 flex flex-col gap-2">
                {user && profile ? (
                    <>
                        <SidebarLink 
                            link={{ label: 'Settings', href: '/settings', icon: <IconSettings className="h-5 w-5 shrink-0" /> }}
                            active={activeView === 'settings'} 
                            navigate={(path) => {
                                navigate(path);
                                setOpen(false); // Close sidebar when settings is clicked
                            }}
                        />
                        
                        {/* Profile section for mobile view */}
                        <div className="md:hidden mt-2 border-t border-border pt-2">
                            <div 
                                className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-accent/50 transition-colors cursor-pointer"
                                onClick={() => setDropdownOpen(!dropdownOpen)}
                            >
                                <div className="flex items-center">
                                    <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center mr-3">
                                        <UserIcon className="h-5 w-5 text-secondary-foreground" />
                                    </div>
                                    <div className="flex flex-col overflow-hidden">
                                        <span className="font-medium text-sm">{profile?.username || user.email?.split('@')[0]}</span>
                                        <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                                    </div>
                                </div>
                                <IconSelector className="h-4 w-4 text-muted-foreground" />
                            </div>
                            
                            {dropdownOpen && (
                                <>
                                    <div 
                                        className="fixed inset-0 z-40" 
                                        onClick={() => setDropdownOpen(false)}
                                    ></div>
                                    <div className="fixed bottom-16 right-4 z-[55] w-56 rounded-md shadow-lg bg-popover border border-border">
                                        <div className="p-3 border-b border-border">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center min-w-0 flex-1">
                                                    <AtSymbolIcon className="h-4 w-4 mr-2 text-muted-foreground shrink-0" />
                                                    <span className="text-sm text-muted-foreground truncate">{user.email}</span>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigator.clipboard.writeText(user.email || '');
                                                        setEmailCopied(true);
                                                        setTimeout(() => setEmailCopied(false), 2000);
                                                    }}
                                                    className="p-1.5 rounded-md hover:bg-accent transition-colors shrink-0"
                                                    aria-label="Copy email"
                                                >
                                                    {emailCopied ? (
                                                        <IconCheck className="h-4 w-4 text-green-500" />
                                                    ) : (
                                                        <IconCopy className="h-4 w-4 text-muted-foreground" />
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                        <div>
                                            <button 
                                                onClick={() => {
                                                    handleLogoutClick();
                                                    setDropdownOpen(false);
                                                }} 
                                                className="flex items-center w-full px-4 py-2 text-sm text-left hover:bg-accent transition-colors text-red-500"
                                            >
                                                <IconLogout className="h-4 w-4 mr-2" />
                                                Logout
                                            </button>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </>
                ) : (
                   <SidebarLink 
                      link={{ label: 'Login / Sign Up', href: '#', icon: <IconLogin className="h-5 w-5 shrink-0" /> }}
                      onClick={handleLoginClick}
                   />
                )}
            </div>
        </SidebarBody>
    );
};

export default AppSidebar;
