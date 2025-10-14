
import type { SupabaseClient } from '@supabase/supabase-js';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Timetable {
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  saturday: number;
  // Sunday is always a holiday
}

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD format
  attendedClasses: number;
  cancelledClasses?: number;
}

export interface CustomHoliday {
  name: string;
  date: Date;
}

export interface SettingsData {
  theme: 'light' | 'dark';
  notifications: {
    enabled: boolean;
    time: string; // "HH:mm"
  };
  attendance: {
    targetPercentage: number;
    includeHolidays: boolean;
    lowAttendanceWarning: {
      enabled: boolean;
      percentage: number;
    };
  };
}

export interface AppData {
  timetable: Timetable;
  startDate: Date;
  endDate: Date;
  customHolidays: CustomHoliday[];
  attendanceRecords: AttendanceRecord[];
  deletedDefaultHolidays: string[]; // Stores dates of default holidays user wants to remove
  settings: SettingsData;
}

export interface AttendanceReport {
  currentMonth: string;
  totalWorkingDays: number;
  totalScheduledClasses: number;

  minimumClassesForTarget: number;
  averageClassesPerDay: number;

  bunkableClasses: number;
  allowedLeaveDays: number;
  workingDaysList: Date[];
  holidaysList: { date: Date; reason: string; isCustom?: boolean }[];
  classesAttended: number;
  classesMissed: number;
  currentAttendancePercentage: number;
  classesToAttendForTarget: number;
}


// --- Friends Feature Types ---
export interface PublicProfile {
  id: string;
  username: string | null;
}

export interface Friend extends PublicProfile {
  friendship_id: string;
}

export interface EnrichedFriend extends Friend {
    app_data: AppData;
    report: AttendanceReport;
}

export interface FriendRequest {
  friendship_id: string;
  created_at: string;
  user: PublicProfile;
}

export interface SentRequest {
  friendship_id: string;
  created_at: string;
  user: PublicProfile;
}

export interface Profile extends PublicProfile {
  app_data: AppData | null;
}


// --- Supabase Types ---

export interface AppDataSerializable {
  timetable: Timetable;
  startDate: string;
  endDate: string;
  customHolidays: { name: string; date: string }[];
  attendanceRecords: AttendanceRecord[];
  deletedDefaultHolidays: string[];
  settings: SettingsData;
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          updated_at: string
          app_data: any | null
          username: string | null
        }
        Insert: {
          id: string
          updated_at?: string | null
          app_data?: any | null
          username?: string | null
        }
        Update: {
          id?: string
          updated_at?: string | null
          app_data?: any | null
          username?: string | null
        }
        Relationships: []
      }
      friendships: {
        Row: {
          id: string
          user_one_id: string
          user_two_id: string
          status: 'pending' | 'accepted' | 'blocked'
          created_at: string
        }
        Insert: {
          id?: string
          user_one_id: string
          user_two_id: string
          status?: 'pending' | 'accepted' | 'blocked'
          created_at?: string
        }
        Update: {
          id?: string
          user_one_id?: string
          user_two_id?: string
          status?: 'pending' | 'accepted' | 'blocked'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_user_one_id_fkey"
            columns: ["user_one_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_user_two_id_fkey"
            columns: ["user_two_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_friends_and_requests: {
        Args: {}
        Returns: {
          friendship_id: string
          friend_id: string
          friend_username: string | null
          status: string
          type: string
          created_at: string
        }[]
      }
      user_exists: {
        Args: {
          email_to_check: string
        }
        Returns: boolean
      }
      get_email_from_username: {
        Args: {
          p_username: string
        }
        Returns: string | null
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
