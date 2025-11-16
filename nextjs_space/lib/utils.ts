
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
  
  const totalMinutes = (endHour * 60 + endMinute) - (startHour * 60 + startMinute) - breakMinutes;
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
