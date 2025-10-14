
import type { AppData, CustomHoliday, SettingsData, Timetable } from '../types';

const STORAGE_KEY = 'attendanceAppData';

const defaultSettings: SettingsData = {
  theme: 'dark',
  notifications: {
    enabled: false,
    time: '17:00',
  },
  attendance: {
    targetPercentage: 75,
    includeHolidays: true,
    lowAttendanceWarning: {
      enabled: true,
      percentage: 80,
    }
  }
};

const parseLoadedData = (jsonString: string): AppData | null => {
  try {
    const data = JSON.parse(jsonString);
    if (!data.timetable || !data.startDate || !data.endDate) {
      return null;
    }
    
    const customHolidays: CustomHoliday[] = (data.customHolidays || []).map((h: any) => {
      if (h && h.date) {
        return { name: h.name || 'Custom Holiday', date: new Date(h.date) };
      }
      return null;
    }).filter((h): h is CustomHoliday => h !== null);

    // Deep merge settings to ensure all nested properties from defaults are present
    const loadedSettings: SettingsData = {
      ...defaultSettings,
      ...(data.settings || {}),
      notifications: {
        ...defaultSettings.notifications,
        ...(data.settings?.notifications || {}),
      },
      attendance: {
        ...defaultSettings.attendance,
        ...(data.settings?.attendance || {}),
        lowAttendanceWarning: {
          ...defaultSettings.attendance.lowAttendanceWarning,
          ...(data.settings?.attendance?.lowAttendanceWarning || {}),
        }
      },
    };

    return {
      timetable: data.timetable,
      startDate: new Date(data.startDate),
      endDate: new Date(data.endDate),
      customHolidays,
      attendanceRecords: data.attendanceRecords || [],
      deletedDefaultHolidays: data.deletedDefaultHolidays || [],
      settings: loadedSettings,
    };
  } catch (error) {
    console.error('Error parsing data from localStorage:', error);
    return null;
  }
};

const loadData = (): AppData | null => {
  try {
    const jsonData = localStorage.getItem(STORAGE_KEY);
    return jsonData ? parseLoadedData(jsonData) : null;
  } catch (error) {
    console.error('Could not load data from localStorage:', error);
    return null;
  }
};

const saveData = (appData: AppData): void => {
  try {
    // Convert Date objects to ISO strings for JSON serialization
    const serializableData = {
      ...appData,
      startDate: appData.startDate.toISOString(),
      endDate: appData.endDate.toISOString(),
      customHolidays: appData.customHolidays.map(h => ({ ...h, date: h.date.toISOString() })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializableData));
  } catch (error) {
    console.error('Could not save data to localStorage:', error);
  }
};

const clearData = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Could not clear data from localStorage:', error);
  }
};

export const storageService = {
  loadData,
  saveData,
  clearData,
};
