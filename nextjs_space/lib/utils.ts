
import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatTime(timeString: string): string {
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

export function calculateShiftHours(startTime: string, endTime: string, breakMinutes: number = 0): number {
  const startHour = parseInt(startTime.split(':')[0]);
  const startMinute = parseInt(startTime.split(':')[1]);
  const endHour = parseInt(endTime.split(':')[0]);
  const endMinute = parseInt(endTime.split(':')[1]);
  
  let totalMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  
  // Handle overnight shifts (e.g., 22:00 to 07:00)
  if (totalMinutes < 0) {
    totalMinutes += 24 * 60; // Add 24 hours in minutes
  }
  
  totalMinutes -= breakMinutes;
  return Math.max(0, totalMinutes / 60);
}

export function getWeekDates(date: Date): Date[] {
  const sunday = new Date(date);
  sunday.setDate(date.getDate() - date.getDay());
  
  const week = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(sunday);
    day.setDate(sunday.getDate() + i);
    week.push(day);
  }
  return week;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function isDateInRange(date: Date, startDate: Date, endDate: Date): boolean {
  const checkDate = new Date(date.getTime());
  checkDate.setHours(0, 0, 0, 0);
  
  const start = new Date(startDate.getTime());
  start.setHours(0, 0, 0, 0);
  
  const end = new Date(endDate.getTime());
  end.setHours(23, 59, 59, 999);
  
  return checkDate >= start && checkDate <= end;
}

export function generateInviteToken(): string {
  return Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
}

// Pay Period Configuration
// Use local time to avoid timezone conversion issues (November is month 10, 0-indexed)
export const PAY_PERIOD_START_DATE = new Date(2025, 10, 16); // November 16, 2025 in local time
export const PAY_PERIOD_LENGTH_DAYS = 14; // 2 weeks

export function getPayPeriodInfo(date: Date): {
  periodNumber: number;
  weekInPeriod: 1 | 2;
  periodStartDate: Date;
  periodEndDate: Date;
} {
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);
  
  const startDate = new Date(PAY_PERIOD_START_DATE);
  startDate.setHours(0, 0, 0, 0);
  
  // Calculate days since the start of the first pay period
  const daysSinceStart = Math.floor((checkDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  
  // Calculate which pay period we're in (starting from 1)
  const periodNumber = Math.floor(daysSinceStart / PAY_PERIOD_LENGTH_DAYS) + 1;
  
  // Calculate which week in the current period (1 or 2)
  const dayInPeriod = daysSinceStart % PAY_PERIOD_LENGTH_DAYS;
  const weekInPeriod = dayInPeriod < 7 ? 1 : 2;
  
  // Calculate period start and end dates
  const periodStartOffset = Math.floor(daysSinceStart / PAY_PERIOD_LENGTH_DAYS) * PAY_PERIOD_LENGTH_DAYS;
  const periodStartDate = new Date(startDate);
  periodStartDate.setDate(startDate.getDate() + periodStartOffset);
  
  const periodEndDate = new Date(periodStartDate);
  periodEndDate.setDate(periodStartDate.getDate() + PAY_PERIOD_LENGTH_DAYS - 1);
  
  return {
    periodNumber,
    weekInPeriod: weekInPeriod as 1 | 2,
    periodStartDate,
    periodEndDate,
  };
}

export function getPayPeriodWeekLabel(date: Date): string {
  const { weekInPeriod } = getPayPeriodInfo(date);
  return weekInPeriod === 1 ? 'First Week' : 'Second Week';
}

// Get all dates for the current pay period (14 days)
export function getPayPeriodDates(date: Date): Date[] {
  const { periodStartDate } = getPayPeriodInfo(date);
  const dates = [];
  
  for (let i = 0; i < PAY_PERIOD_LENGTH_DAYS; i++) {
    const day = new Date(periodStartDate);
    day.setDate(periodStartDate.getDate() + i);
    dates.push(day);
  }
  
  return dates;
}

// Get all weeks in the current month (as arrays of 7 dates each)
export function getMonthWeeks(date: Date): Date[][] {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // Get first day of month and find its Sunday
  const firstOfMonth = new Date(year, month, 1);
  const firstSunday = new Date(firstOfMonth);
  firstSunday.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());
  
  // Get last day of month and find its Saturday
  const lastOfMonth = new Date(year, month + 1, 0);
  const lastSaturday = new Date(lastOfMonth);
  lastSaturday.setDate(lastOfMonth.getDate() + (6 - lastOfMonth.getDay()));
  
  const weeks = [];
  let currentDate = new Date(firstSunday);
  
  while (currentDate <= lastSaturday) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push(new Date(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
    weeks.push(week);
  }
  
  return weeks;
}
