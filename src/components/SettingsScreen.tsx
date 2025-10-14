import React, { useState, useEffect, useRef } from 'react';
import type { SettingsData, PublicProfile } from '../types';
import type { User } from '@supabase/gotrue-js';
import { SettingsCard, SettingsCardHeader, SettingsCardContent, SettingsCardTitle, SettingsCardDescription } from './ui/SettingsCard';
import Switch from './ui/Switch';
import { MoonIcon, BellIcon, TargetIcon, UserIcon, CheckIcon, LoadingSpinner, KeyIcon } from './icons/Icons';
import { IconRefresh, IconLogout } from '@tabler/icons-react';
import ConfirmationModal from './ui/ConfirmationModal';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { dataService } from '../services/dataService';
import ChangePasswordModal from './ChangePasswordModal';


interface SettingsScreenProps {
    settings: SettingsData;
    onSave: (newSettings: SettingsData) => void;
    onClearData: () => void;
    onLogout: () => void;
    user: User | null;
    profile: PublicProfile | null;
    onProfileUpdate: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ settings, onSave, onClearData, onLogout, user, profile, onProfileUpdate }) => {
    const [localSettings, setLocalSettings] = useState<SettingsData>(settings);
    const [notificationPermission, setNotificationPermission] = useState(Notification.permission);
    const [isSaved, setIsSaved] = useState(false);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [username, setUsername] = useState('');
    const [usernameLoading, setUsernameLoading] = useState(true);
    const [isUsernameSaved, setIsUsernameSaved] = useState(false);
    const [usernameError, setUsernameError] = useState('');
    const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);


    useEffect(() => {
        setLocalSettings(settings);
    }, [settings]);

    useEffect(() => {
        if(user && profile) {
            setUsernameLoading(true);
            setUsername(profile.username ?? '');
            setUsernameLoading(false);
        }
    }, [user, profile]);

    const handleFieldChange = <T extends keyof SettingsData[K], K extends 'notifications' | 'attendance'>(
        section: K,
        field: T,
        value: SettingsData[K][T]
    ) => {
        setLocalSettings(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [field]: value
            }
        }));
    };
    
    const handleLowAttendanceChange = (field: 'enabled' | 'percentage', value: boolean | number) => {
        setLocalSettings(prev => ({
            ...prev,
            attendance: {
                ...prev.attendance,
                lowAttendanceWarning: {
                    ...prev.attendance.lowAttendanceWarning,
                    [field]: value,
                }
            }
        }));
    }

    const requestNotificationPermission = () => {
        Notification.requestPermission().then(permission => {
            setNotificationPermission(permission);
        });
    };

    const handleSave = () => {
        onSave(localSettings);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
    };

    const handleUsernameSave = async () => {
        if (!user || !username.trim()) return;
        setUsernameError('');
        setUsernameLoading(true);
        try {
            await dataService.updateUsername(user.id, username.trim());
            await onProfileUpdate();
            setIsUsernameSaved(true);
            setTimeout(() => setIsUsernameSaved(false), 2500);
        } catch (error: any) {
            if (error.message.includes('duplicate key value violates unique constraint')) {
                setUsernameError('This username is already taken.');
            } else if (error.message.includes('violates check constraint "username_validation"')) {
                setUsernameError('Username must be 3-20 characters long and can only contain letters, numbers, and underscores.');
            } else {
                setUsernameError('Failed to update username.');
            }
        } finally {
            setUsernameLoading(false);
        }
    }
    
    const isDirty = JSON.stringify(localSettings) !== JSON.stringify(settings);

    return (
        <div className="max-w-4xl mx-auto">
            <div className="mb-6">
                
                <p className="text-muted-foreground">Customize your attendance tracking preferences.</p>
            </div>

            <div className="space-y-8">
                {/* Appearance */}
                <SettingsCard>
                    <SettingsCardHeader>
                        <MoonIcon className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div>
                            <SettingsCardTitle>Appearance</SettingsCardTitle>
                            <SettingsCardDescription>Adjust the look and feel of the app.</SettingsCardDescription>
                        </div>
                    </SettingsCardHeader>
                    <SettingsCardContent>
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="font-medium">Theme</h4>
                                <p className="text-sm text-muted-foreground">Choose your preferred theme.</p>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                               <span>Light</span>
                               <Switch 
                                 checked={localSettings.theme === 'dark'} 
                                 onCheckedChange={(checked) => setLocalSettings(prev => ({ ...prev, theme: checked ? 'dark' : 'light' }))}
                               />
                               <span>Dark</span>
                            </div>
                        </div>
                    </SettingsCardContent>
                </SettingsCard>

                {/* Notifications */}
                <SettingsCard>
                    <SettingsCardHeader>
                         <BellIcon className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div>
                            <SettingsCardTitle>Notifications</SettingsCardTitle>
                            <SettingsCardDescription>Manage how you receive reminders.</SettingsCardDescription>
                        </div>
                    </SettingsCardHeader>
                    <SettingsCardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="font-medium">Daily Reminders</h4>
                                <p className="text-sm text-muted-foreground">Get reminded to log your attendance.</p>
                            </div>
                            <Switch 
                                checked={localSettings.notifications.enabled} 
                                onCheckedChange={(checked) => handleFieldChange('notifications', 'enabled', checked)}
                            />
                        </div>
                         {localSettings.notifications.enabled && (
                            <div className="pl-4 space-y-4">
                                <div>
                                    <label htmlFor="notif-time" className="font-medium text-sm">Notification Time</label>
                                    <p className="text-xs text-muted-foreground mb-1">Time when you'll receive daily attendance reminders.</p>
                                    <input
                                        id="notif-time"
                                        type="time"
                                        value={localSettings.notifications.time}
                                        onChange={(e) => handleFieldChange('notifications', 'time', e.target.value)}
                                        className="focusable-input mt-1 block w-full sm:w-48 px-3 py-2 bg-input border border-border rounded-md shadow-sm text-sm"
                                    />
                                </div>
                                <div>
                                {notificationPermission === 'default' && (
                                    <button onClick={requestNotificationPermission} className="px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80">
                                        Enable browser notifications
                                    </button>
                                )}
                                {notificationPermission === 'granted' && (
                                    <p className="text-sm text-green-500">✓ Browser notifications are enabled.</p>
                                )}
                                {notificationPermission === 'denied' && (
                                    <p className="text-sm text-destructive">Browser notifications are blocked. You'll need to enable them in your browser settings.</p>
                                )}
                                </div>
                            </div>
                         )}
                    </SettingsCardContent>
                </SettingsCard>

                {/* Attendance Settings */}
                <SettingsCard>
                    <SettingsCardHeader>
                        <TargetIcon className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div>
                            <SettingsCardTitle>Attendance Settings</SettingsCardTitle>
                            <SettingsCardDescription>Define how your attendance is calculated.</SettingsCardDescription>
                        </div>
                    </SettingsCardHeader>
                    <SettingsCardContent className="space-y-6">
                        <div>
                            <label htmlFor="target-perc" className="font-medium text-sm">Target Attendance Percentage</label>
                            <p className="text-xs text-muted-foreground mb-1">Minimum attendance percentage you want to maintain.</p>
                            <input
                                id="target-perc"
                                type="number"
                                min="1"
                                max="100"
                                value={localSettings.attendance.targetPercentage}
                                onChange={(e) => handleFieldChange('attendance', 'targetPercentage', parseInt(e.target.value, 10) || 0)}
                                className="focusable-input mt-1 block w-full sm:w-48 px-3 py-2 bg-input border border-border rounded-md shadow-sm text-sm"
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="font-medium">Include Government Holidays</h4>
                                <p className="text-sm text-muted-foreground">Exclude government holidays from attendance calculations.</p>
                            </div>
                            <Switch 
                                checked={localSettings.attendance.includeHolidays}
                                onCheckedChange={(checked) => handleFieldChange('attendance', 'includeHolidays', checked)}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="font-medium">Low Attendance Warning</h4>
                                <p className="text-sm text-muted-foreground">Get a warning when your attendance drops below a threshold.</p>
                            </div>
                            <Switch
                                checked={localSettings.attendance.lowAttendanceWarning.enabled}
                                onCheckedChange={(checked) => handleLowAttendanceChange('enabled', checked)}
                             />
                        </div>
                        {localSettings.attendance.lowAttendanceWarning.enabled && (
                            <div className="pl-4">
                                <label htmlFor="warn-perc" className="font-medium text-sm">Warning Percentage</label>
                                <p className="text-xs text-muted-foreground mb-1">Get warned if attendance drops below this value.</p>
                                <input
                                    id="warn-perc"
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={localSettings.attendance.lowAttendanceWarning.percentage}
                                    onChange={(e) => handleLowAttendanceChange('percentage', parseInt(e.target.value, 10) || 0)}
                                    className="focusable-input mt-1 block w-full sm:w-48 px-3 py-2 bg-input border border-border rounded-md shadow-sm text-sm"
                                />
                            </div>
                        )}
                    </SettingsCardContent>
                </SettingsCard>
                
                 {/* Account */}
                <SettingsCard>
                    <SettingsCardHeader>
                        <UserIcon className="h-5 w-5 text-muted-foreground shrink-0" />
                        <div>
                            <SettingsCardTitle>Account</SettingsCardTitle>
                            <SettingsCardDescription>Manage your application data and session.</SettingsCardDescription>
                        </div>
                    </SettingsCardHeader>
                    <SettingsCardContent className="space-y-4">
                       {user && isSupabaseConfigured && (
                           <div className="bg-muted/50 p-4 rounded-lg space-y-4">
                                <div className="flex items-start gap-4">
                                    <div className="relative shrink-0">
                                        <div className="h-20 w-20 rounded-full bg-secondary flex items-center justify-center">
                                            <UserIcon className="h-10 w-10 text-secondary-foreground" />
                                        </div>
                                    </div>
                                    <div className="flex-grow space-y-2">
                                        <div>
                                            <label htmlFor="username" className="block text-sm font-medium text-muted-foreground">Username</label>
                                            <div className="flex items-center gap-2 mt-1">
                                              <input
                                                  id="username"
                                                  type="text"
                                                  value={username}
                                                  onChange={e => setUsername(e.target.value)}
                                                  placeholder="Set your unique username"
                                                  className="focusable-input w-full px-3 py-2 bg-input border border-border rounded-md shadow-sm text-sm"
                                              />
                                              <button onClick={handleUsernameSave} disabled={usernameLoading || isUsernameSaved} className="px-4 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 w-28 transition-all">
                                                  {usernameLoading ? <LoadingSpinner className="h-4 w-4 mx-auto"/> : isUsernameSaved ? <span className="flex items-center justify-center gap-2">
                                                    <CheckIcon className="h-4 w-4"/> Saved!
                                                </span> : "Save"}
                                              </button>
                                            </div>
                                            {usernameError && <p className="text-xs text-destructive mt-1">{usernameError}</p>}
                                        </div>
                                         <p className="text-sm text-muted-foreground">Logged in as {user.email}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <button onClick={() => setIsChangePasswordModalOpen(true)} className="px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                                    <span className="flex items-center justify-center gap-2"><KeyIcon className="h-4 w-4"/>
                                        Change Password
                                    </span>
                                  </button>
                                  <button onClick={onLogout} className="px-4 py-2 rounded-md text-sm font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                                      <span className="flex items-center justify-center gap-2"><IconLogout className="h-4 w-4"/>
                                          Log Out
                                      </span>
                                  </button>
                                </div>
                           </div>
                       )}
                       <div className="bg-muted/50 p-4 rounded-lg flex items-center justify-between">
                            <div>
                                <h4 className="font-semibold text-destructive">Reset Data</h4>
                                <p className="text-sm text-muted-foreground">
                                    Permanently delete all data. This action cannot be undone.
                                </p>
                            </div>
                            <button onClick={() => setIsConfirmModalOpen(true)} className="px-4 py-2 rounded-md text-sm font-medium bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">
                                <span className="flex items-center gap-2"><IconRefresh className="h-4 w-4"/>
                                    Reset Data
                                </span>
                            </button>
                        </div>
                    </SettingsCardContent>
                </SettingsCard>
            </div>
            
            <div className="sticky bottom-0 mt-8 py-4 bg-background/80 backdrop-blur-sm flex justify-end">
                <button
                    onClick={handleSave}
                    disabled={!isDirty || isSaved}
                    className="px-6 py-1.5 rounded-md text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed transition-all w-28"
                >
                    {isSaved ? <span className="flex items-center justify-center gap-2"><CheckIcon className="h-4 w-4"/> Saved</span> : 'Save'}
                </button>
            </div>

            <ConfirmationModal
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={onClearData}
                title="Reset All Data"
                message="Are you sure you want to permanently delete all your data? This action cannot be undone."
                confirmText="Yes, Reset"
                cancelText="Cancel"
            />
            
            {user && (
                <ChangePasswordModal
                    isOpen={isChangePasswordModalOpen}
                    onClose={() => setIsChangePasswordModalOpen(false)}
                    userEmail={user.email!}
                />
            )}
        </div>
    );
};

export default SettingsScreen;