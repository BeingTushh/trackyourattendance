
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Session, User } from '@supabase/gotrue-js';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';

import SetupScreen from './components/SetupScreen';
import DashboardScreen from './components/DashboardScreen';
import AppSidebar from './components/AppSidebar';
import AuthScreen from './AuthScreen';
import SettingsScreen from './components/SettingsScreen';
import EditTimetablePage from './components/EditTimetablePage';
import AnalyticsScreen from './components/AnalyticsScreen';
import FriendsScreen from './components/FriendsScreen'; 
import AddHolidayModal from './components/AddHolidayModal';
import AttendanceLogModal from './components/AttendanceLogModal';
import AllHolidaysModal from './components/AllHolidaysModal';

import { storageService } from './services/storageService';
import { dataService } from './services/dataService';
import { attendanceService } from './services/attendanceService';
import type { AppData, AttendanceReport, CustomHoliday, PublicProfile, SettingsData, Timetable, AttendanceRecord } from './types';
import { LoadingSpinner } from './components/icons/Icons';
import { format, isSameDay } from 'date-fns';
import { Sidebar } from './components/ui/sidebar';
import { IconLogout, IconCopy, IconCheck } from '@tabler/icons-react';
import { UserIcon, AtSymbolIcon } from './components/icons/Icons';


const App: React.FC = () => {
  // --- Authentication State ---
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // --- Granular App Data State ---
  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [customHolidays, setCustomHolidays] = useState<CustomHoliday[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [deletedDefaultHolidays, setDeletedDefaultHolidays] = useState<string[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);

  // --- UI & Loading State ---
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAuthScreen, setShowAuthScreen] = useState(false);
  
  // --- Routing State ---
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  
  // --- Modal State ---
  const [logModalState, setLogModalState] = useState<{ isOpen: boolean; day: Date | null }>({ isOpen: false, day: null });
  const [isAllHolidaysModalOpen, setIsAllHolidaysModalOpen] = useState(false);
  const [isAddHolidayModalOpen, setIsAddHolidayModalOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  const isDataInitialized = useMemo(() => !!timetable && !!startDate && !!endDate && !!settings, [timetable, startDate, endDate, settings]);
  
  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  }, []);
  
  // --- Effects ---

  // Handle URL changes for routing (back/forward buttons)
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handlePopState);
    
    // Set initial path
    if (window.location.pathname === '/') {
        navigate('/dashboard');
    }
    
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [navigate]);

  // Derive active view from current path
  const activeView = useMemo(() => {
    switch(currentPath) {
      case '/dashboard': return 'dashboard';
      case '/analytics': return 'analytics';
      case '/friends': return 'friends';
      case '/edit-schedule': return 'editTimetable';
      case '/settings': return 'settings';
      default: return 'dashboard';
    }
  }, [currentPath]);
  
  // Auth state listener
  useEffect(() => {
    setAuthLoading(true);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setShowAuthScreen(false);
        setAuthLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Data loading logic
  useEffect(() => {
    if (authLoading) return;

    const loadDataAndProfile = async () => {
        setDataLoading(true);
        setError(null);
        let data: AppData | null = null;
        let userProfile: PublicProfile | null = null;
        try {
            if (session?.user) {
                const [appDataResult, profileResult] = await Promise.all([
                    dataService.fetchData(session.user.id),
                    dataService.getProfile(session.user.id)
                ]);
                data = appDataResult;
                userProfile = profileResult;
            } else {
                data = storageService.loadData();
            }
            if (data) {
                setTimetable(data.timetable);
                setStartDate(data.startDate);
                setEndDate(data.endDate);
                setCustomHolidays(data.customHolidays);
                setAttendanceRecords(data.attendanceRecords);
                setDeletedDefaultHolidays(data.deletedDefaultHolidays);
                setSettings(data.settings);
            } else {
                // Reset all states if no data is found
                handleReset(true);
            }
            setProfile(userProfile);
        } catch (e: any) {
            setError(`Failed to load data: ${e.message}`);
            handleReset(true);
            setProfile(null);
        } finally {
            setDataLoading(false);
        }
    };

    loadDataAndProfile();
  }, [session, authLoading]);

  // Auto-save data on change
  useEffect(() => {
    if (authLoading || dataLoading || !isDataInitialized) return;

    const appData: AppData = { timetable, startDate, endDate, customHolidays, attendanceRecords, deletedDefaultHolidays, settings };
    
    const handler = setTimeout(() => {
      try {
        if (session?.user) {
            dataService.saveData(session.user.id, appData);
        } else {
            storageService.saveData(appData);
        }
      } catch (e: any) {
          console.error("Failed to auto-save data:", e);
          setError("Could not save your changes automatically.");
      }
    }, 1000); // Debounce saving

    return () => clearTimeout(handler);
    
  }, [timetable, startDate, endDate, customHolidays, attendanceRecords, deletedDefaultHolidays, settings, session, authLoading, dataLoading, isDataInitialized]);

  // Theme management
  useEffect(() => {
    if (!settings?.theme) return;
    const theme = settings.theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [settings?.theme]);
  
  // --- Callbacks & Handlers ---

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
        try {
            const userProfile = await dataService.getProfile(session.user.id);
            setProfile(userProfile);
        } catch (e: any) {
            setError(`Failed to refresh profile: ${e.message}`);
        }
    }
  }, [session]);

  const handleSetupComplete = useCallback((data: AppData) => {
    setTimetable(data.timetable);
    setStartDate(data.startDate);
    setEndDate(data.endDate);
    setCustomHolidays(data.customHolidays);
    setAttendanceRecords(data.attendanceRecords);
    setDeletedDefaultHolidays(data.deletedDefaultHolidays);
    setSettings(data.settings);
    setError(null);
  }, []);

  const handleReset = useCallback(async (isSilent = false) => {
    setTimetable(null);
    setStartDate(null);
    setEndDate(null);
    setCustomHolidays([]);
    setAttendanceRecords([]);
    setDeletedDefaultHolidays([]);
    setSettings(null);
    if (!isSilent) setError(null);
    
    try {
        if(session?.user) {
            await dataService.clearData(session.user.id);
        } else {
            storageService.clearData();
        }
    } catch(e: any) {
        console.error("Failed to clear data:", e);
        if (!isSilent) setError("Could not clear your data.");
    }
  }, [session]);
  
  const handleLogout = async () => {
      setDataLoading(true);
      const { error } = await supabase.auth.signOut();
      if (error) {
          setError(error.message);
      } else {
          handleReset(true);
          setSession(null);
          setUser(null);
          setProfile(null);
      }
      setDataLoading(false);
  }

  const handleSaveFromEditPage = useCallback((newTimetable: Timetable, newStartDate: Date, newEndDate: Date, resetLogs: boolean) => {
    setTimetable(newTimetable);
    setStartDate(newStartDate);
    setEndDate(newEndDate);
    if (resetLogs) {
        setAttendanceRecords([]);
    }
    navigate('/dashboard');
  }, [navigate]);

  const handleLogAttendance = useCallback((date: Date, attendedClasses: number, cancelledClasses: number) => {
    const dateString = format(date, 'yyyy-MM-dd');
    setAttendanceRecords(prevRecords => {
      const updatedRecords = [...prevRecords];
      const recordIndex = updatedRecords.findIndex(r => r.date === dateString);
      if (recordIndex > -1) {
          updatedRecords[recordIndex] = { ...updatedRecords[recordIndex], attendedClasses, cancelledClasses };
      } else {
          updatedRecords.push({ date: dateString, attendedClasses, cancelledClasses });
      }
      return updatedRecords;
    });
  }, []);

  const handleClearLog = useCallback((date: Date) => {
    const dateString = format(date, 'yyyy-MM-dd');
    setAttendanceRecords(prevRecords => prevRecords.filter(r => r.date !== dateString));
  }, []);

  const handleAddHoliday = useCallback((holiday: CustomHoliday) => {
    setCustomHolidays(prevHolidays => {
        if (prevHolidays.some(h => isSameDay(h.date, holiday.date))) {
            return prevHolidays;
        }
        const updatedHolidays = [...prevHolidays, holiday];
        updatedHolidays.sort((a, b) => a.date.getTime() - b.date.getTime());
        return updatedHolidays;
    });
  }, []);

  const handleDeleteHolidays = useCallback((holidaysToDelete: { date: Date; isCustom?: boolean }[]) => {
    const customHolidaysToDelete = holidaysToDelete.filter(h => h.isCustom).map(h => h.date);
    const defaultHolidaysToDelete = holidaysToDelete.filter(h => !h.isCustom).map(h => format(h.date, 'yyyy-MM-dd'));
    
    setCustomHolidays(prev => prev.filter(holiday => !customHolidaysToDelete.some(dateToDelete => isSameDay(holiday.date, dateToDelete))));
    setDeletedDefaultHolidays(prev => [...new Set([...prev, ...defaultHolidaysToDelete])]);
  }, []);
  
  const attendanceReport: AttendanceReport | null = useMemo(() => {
    if (!isDataInitialized) return null;
    try {
        return attendanceService.generateReport(
          timetable, startDate, customHolidays, attendanceRecords,
          deletedDefaultHolidays, settings.attendance.includeHolidays,
          settings.attendance.targetPercentage
        );
    } catch(e) {
        console.error("Error generating report:", e);
        setError("There was an error calculating your attendance. Please check your settings.");
        return null;
    }
  }, [isDataInitialized, timetable, startDate, customHolidays, attendanceRecords, deletedDefaultHolidays, settings]);

  const renderContent = () => {
      if (activeView === 'friends') {
        return user ? <FriendsScreen user={user} /> : null;
      }
      
      if (activeView === 'settings') {
        if (!isDataInitialized) return null;
        return (
            <SettingsScreen
              settings={settings}
              onSave={setSettings}
              onClearData={handleReset}
              onLogout={handleLogout}
              user={user}
              profile={profile}
              onProfileUpdate={refreshProfile}
            />
        );
      }

      if (!isDataInitialized || !attendanceReport) return null;
      
      if (activeView === 'dashboard') {
        return (
            <DashboardScreen 
                report={attendanceReport} 
                timetable={timetable}
                settings={settings}
                startDate={startDate}
                endDate={endDate}
                customHolidays={customHolidays}
                deletedDefaultHolidays={deletedDefaultHolidays}
                attendanceRecords={attendanceRecords}
                onLogAttendance={handleLogAttendance}
                onClearLog={handleClearLog}
                onAddHoliday={handleAddHoliday}
                onDeleteHolidays={handleDeleteHolidays}
                onOpenLogModal={(day) => setLogModalState({ isOpen: true, day })}
                onOpenAllHolidaysModal={() => setIsAllHolidaysModalOpen(true)}
                onOpenAddHolidayModal={() => setIsAddHolidayModalOpen(true)}
            />
        );
      }
      if (activeView === 'analytics') {
        return <AnalyticsScreen 
          timetable={timetable} 
          attendanceRecords={attendanceRecords} 
          startDate={startDate} 
          endDate={endDate} 
        />;
      }
      if (activeView === 'editTimetable') {
        return (
            <EditTimetablePage
                timetable={timetable}
                startDate={startDate}
                endDate={endDate}
                onSave={handleSaveFromEditPage}
                onCancel={() => navigate('/dashboard')}
            />
        );
      }
      return null;
  }

  if (authLoading || dataLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <LoadingSpinner className="h-12 w-12 text-primary" />
      </div>
    );
  }

  if (showAuthScreen || (!session && isSupabaseConfigured && !isDataInitialized)) {
      return <AuthScreen />;
  }

  if (!isDataInitialized) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center p-4">
              <SetupScreen onSetupComplete={handleSetupComplete} />
              <footer className="text-center p-4 text-xs text-muted-foreground mt-8">
                  <p>Attendance Tracker | Built with React</p>
              </footer>
          </div>
      );
  }
  
  if (!attendanceReport && activeView !== 'friends' && activeView !== 'settings') {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 text-center">
            <LoadingSpinner className="h-12 w-12 text-primary mb-4" />
            <p className="text-muted-foreground">Generating your attendance report...</p>
        </div>
    )
  }

  return (
    <>
      <div className="flex h-screen w-full bg-background flex-col md:flex-row">
          <Sidebar animate={true}>
              <AppSidebar
                activeView={activeView}
                user={user}
                profile={profile}
                onLogout={handleLogout}
                onLoginClick={() => setShowAuthScreen(true)}
                navigate={navigate}
              />
          </Sidebar>

          <main className="flex-1 flex flex-col overflow-y-auto md:ml-[70px]">
              <div className="flex justify-between items-center p-4 border-b border-border">
                <div className="flex items-center">
                  <h1 className="text-2xl font-bold mr-4">{activeView === 'dashboard' ? 'Dashboard' : 
                    activeView === 'analytics' ? 'Analytics' : 
                    activeView === 'friends' ? 'Friends' : 
                    activeView === 'editTimetable' ? 'Edit Schedule' : 
                    activeView === 'settings' ? 'Settings' : 'Dashboard'}</h1>
                </div>
                {user && (
                  <div className="relative hidden md:block">
                    <button 
                      onClick={() => setProfileDropdownOpen(!profileDropdownOpen)} 
                      className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
                    >
                      <UserIcon className="h-6 w-6 text-secondary-foreground" />
                    </button>
                    
                    {profileDropdownOpen && (
                      <>
                        <div 
                          className="fixed inset-0 z-40" 
                          onClick={() => setProfileDropdownOpen(false)}
                        ></div>
                        <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-popover border border-border z-50">
                          <div className="p-4 border-b border-border">
                            <div className="flex items-center mb-2">
                              <UserIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                              <span className="font-medium">{profile?.username || user.email?.split('@')[0]}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center min-w-0 flex-1">
                                <AtSymbolIcon className="h-4 w-4 mr-2 text-muted-foreground shrink-0" />
                                <span className="text-sm text-muted-foreground truncate">{user.email}</span>
                              </div>
                              <button
                                onClick={() => {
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
                                handleLogout();
                                setProfileDropdownOpen(false);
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
                )}
              </div>
              <div className="flex-1 p-4 md:p-6 lg:p-8">
                {error && (
                    <div className="bg-destructive/20 border-l-4 border-destructive text-destructive p-4 mb-6 rounded-md shadow-md" role="alert">
                        <p className="font-bold">Error</p>
                        <p>{error}</p>
                    </div>
                )}
                {renderContent()}
              </div>
          </main>
      </div>

      {/* --- Modals --- */}
      {isAddHolidayModalOpen && (
        <AddHolidayModal 
            onClose={() => setIsAddHolidayModalOpen(false)} 
            onAddHoliday={handleAddHoliday} 
        />
      )}
      {logModalState.isOpen && logModalState.day && (
        <AttendanceLogModal
          date={logModalState.day}
          isOpen={logModalState.isOpen}
          onClose={() => setLogModalState({ isOpen: false, day: null })}
          onSave={(attended, cancelled) => {
            if(logModalState.day) handleLogAttendance(logModalState.day, attended, cancelled);
          }}
          onClear={() => {
            if(logModalState.day) handleClearLog(logModalState.day);
          }}
          record={attendanceRecords.find(r => r.date === format(logModalState.day!, 'yyyy-MM-dd'))}
          scheduledClasses={attendanceService.getClassesForDay(logModalState.day, timetable!)}
        />
      )}
      {isAllHolidaysModalOpen && (
        <AllHolidaysModal 
            onClose={() => setIsAllHolidaysModalOpen(false)} 
            startDate={startDate!}
            endDate={endDate!}
            customHolidays={customHolidays}
            deletedDefaultHolidays={deletedDefaultHolidays}
            includeHolidays={settings!.attendance.includeHolidays}
        />
      )}
    </>
  );
};

export default App;
