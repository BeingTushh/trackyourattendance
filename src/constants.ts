// Hardcoded Indian Government Holidays for 2024
export const INDIAN_HOLIDAYS_2024: { date: string, name: string }[] = [
  { date: '2024-01-26', name: 'Republic Day' },
  { date: '2024-03-25', name: 'Holi' },
  { date: '2024-03-29', name: 'Good Friday' },
  { date: '2024-04-11', name: 'Id-ul-Fitar' },
  { date: '2024-04-17', name: 'Ram Navami' },
  { date: '2024-04-21', name: 'Mahavir Jayanti' },
  { date: '2024-05-23', name: 'Buddha Purnima' },
  { date: '2024-06-17', name: 'Id-ul-Zuha (Bakrid)' },
  { date: '2024-07-17', name: 'Muharram' },
  { date: '2024-08-15', name: 'Independence Day' },
  { date: '2024-08-26', name: 'Janmashtami' },
  { date: '2024-09-16', name: 'Milad-un-Nabi' },
  { date: '2024-10-02', name: 'Gandhi Jayanti' },
  { date: '2024-10-12', name: 'Dussehra' },
  { date: '2024-10-31', name: 'Diwali' },
  { date: '2024-11-15', name: 'Guru Nanak Jayanti' },
  { date: '2024-12-25', name: 'Christmas Day' },
];

// Hardcoded Indian Government Holidays for 2025
export const INDIAN_HOLIDAYS_2025: { date: string, name: string }[] = [
  { date: '2025-01-14', name: 'Makar Sankranti / Pongal' },
  { date: '2025-01-26', name: 'Republic Day' },
  { date: '2025-03-14', name: 'Holi' },
  { date: '2025-03-31', name: 'Id-ul-Fitar' },
  { date: '2025-04-14', name: 'Ambedkar Jayanti' },
  { date: '2025-04-18', name: 'Good Friday' },
  { date: '2025-05-01', name: 'May Day' },
  { date: '2025-06-07', name: 'Id-ul-Zuha (Bakrid)' },
  { date: '2025-08-15', name: 'Independence Day' },
  { date: '2025-08-29', name: 'Ganesh Chaturthi' },
  { date: '2025-10-02', name: 'Gandhi Jayanti' },
  { date: '2025-10-03', name: 'Dussehra' },
  { date: '2025-10-21', name: 'Diwali' },
  { date: '2025-11-05', name: 'Guru Nanak Jayanti' },
  { date: '2025-12-25', name: 'Christmas Day' },
];

export const INDIAN_HOLIDAYS = [...INDIAN_HOLIDAYS_2024, ...INDIAN_HOLIDAYS_2025];

export const PWD_REQUIREMENTS = [
    { regex: /.{8,}/, text: "At least 8 characters" },
    { regex: /[0-9]/, text: "At least 1 number" },
    { regex: /[a-z]/, text: "At least 1 lowercase letter" },
    { regex: /[A-Z]/, text: "At least 1 uppercase letter" },
    { regex: /[^A-Za-z0-9]/, text: "At least 1 special character" },
];