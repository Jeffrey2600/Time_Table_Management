export interface Teacher {
  id: string;
  name: string;
  subject: string;
}

export interface TimeSlot {
  period: number;
  subject: string;
  teacher: string;
  classroom: string;
}

export interface DaySchedule {
  day: string;
  timeSlots: TimeSlot[];
}

export interface TimetableData {
  classrooms: string[];
  teachers: Teacher[];
  periodsPerDay: number;
  schedule: DaySchedule[];
}

export interface SetupFormData {
  numClassrooms: number;
  teachers: Teacher[];
  periodsPerDay: number;
}

export interface TeacherWorkload {
  teacherId: string;
  teacherName: string;
  subjects: string[]; // Changed from single subject to array of subjects
  periodsPerDay: { [day: string]: number };
  totalPeriodsWeek: number;
  freePeriodsPerDay: { [day: string]: number };
  utilization: number;
  isOverloaded: boolean; // Added to track overloading
}

export interface TimetableAnalytics {
  totalPeriods: number;
  teacherWorkloads: TeacherWorkload[];
  averageUtilization: number;
  minimumTeachersRequired: number;
}