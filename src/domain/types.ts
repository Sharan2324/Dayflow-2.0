export type DayType = 'WEEKDAY' | 'SATURDAY' | 'THIRD_SATURDAY_HOLIDAY' | 'SUNDAY' | 'HOLIDAY';

export type RoutineActivity = {
  title: string;
  category: string;
  weekday: number;
  startMinute: number;
  endMinute: number;
  isFixed: boolean;
  skipsThirdSaturday?: boolean;
};

export type TaskInput = {
  title: string;
  description?: string;
  category?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  estimatedMinutes?: number;
  deadline?: string;
};
