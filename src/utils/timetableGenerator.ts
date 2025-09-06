import { Teacher, DaySchedule, TimeSlot, SetupFormData, TeacherWorkload, TimetableAnalytics } from '@/types/timetable';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Break and lunch times (in minutes from start of day at 9:10 AM)
const BREAK_1_START = 100; // 10:50 AM (100 minutes from 9:10 AM)
const BREAK_1_END = 120;   // 11:10 AM
const LUNCH_START = 220;   // 12:50 PM (220 minutes from 9:10 AM)
const LUNCH_END = 260;     // 1:30 PM
const BREAK_2_START = 350; // 3:00 PM (350 minutes from 9:10 AM)
const BREAK_2_END = 360;   // 3:10 PM

// Global tracking for lab assignments across the week
let weeklyLabAssignments: Map<string, Map<string, string>> = new Map(); // classroom -> {labSubject -> day}
let dailyLabAllocations: Map<string, Set<string>> = new Map(); // day -> Set of classrooms with labs
let labSessionPreferences: Map<string, 'forenoon' | 'afternoon'> = new Map(); // classroom -> preferred session

export function calculateMinimumTeachers(numClassrooms: number, periodsPerDay: number): number {
  // Minimum teachers needed = number of classrooms (since each period needs one teacher per classroom)
  // But also consider that teachers shouldn't be overworked (max 6-7 periods per day is reasonable)
  const maxPeriodsPerTeacher = 6;
  const totalPeriodsPerDay = numClassrooms * periodsPerDay;
  const minBasedOnWorkload = Math.ceil(totalPeriodsPerDay / maxPeriodsPerTeacher);
  
  // Minimum is at least the number of classrooms (for simultaneous periods)
  return Math.max(numClassrooms, minBasedOnWorkload);
}

export function generateTimetable(data: SetupFormData): DaySchedule[] {
  const { numClassrooms, teachers, periodsPerDay } = data;
  const classrooms = Array.from({ length: numClassrooms }, (_, i) => `Class ${i + 1}`);
  
  // Reset weekly lab assignments and tracking
  weeklyLabAssignments = new Map();
  dailyLabAllocations = new Map();
  labSessionPreferences = new Map();
  
  // Initialize daily lab allocations tracking
  DAYS.forEach(day => {
    dailyLabAllocations.set(day, new Set());
  });
  
  // Initialize session preferences for classrooms (alternate between forenoon and afternoon)
  classrooms.forEach((classroom, index) => {
    labSessionPreferences.set(classroom, index % 2 === 0 ? 'forenoon' : 'afternoon');
  });
  
  // Separate lab and regular teachers
  const labTeachers = teachers.filter(teacher => 
    teacher.subject.toLowerCase().includes('lab')
  );
  const regularTeachers = teachers.filter(teacher => 
    !teacher.subject.toLowerCase().includes('lab')
  );
  
  return DAYS.map((day, dayIndex) => ({
    day,
    timeSlots: generateDayScheduleWithLabs(classrooms, regularTeachers, labTeachers, periodsPerDay, day, dayIndex)
  }));
}

function generateDayScheduleWithLabs(
  classrooms: string[], 
  regularTeachers: Teacher[], 
  labTeachers: Teacher[],
  periodsPerDay: number,
  currentDay: string,
  dayIndex: number
): TimeSlot[] {
  const schedule: TimeSlot[] = [];
  const classSubjects = new Map<string, Set<string>>(); // Track subjects already assigned to each class
  const teacherWorkloadToday = new Map<string, number>(); // Track teacher workload for today
  const occupiedSlots = new Set<string>(); // Track occupied period-classroom combinations
  
  // Initialize tracking
  classrooms.forEach(classroom => {
    classSubjects.set(classroom, new Set());
    if (!weeklyLabAssignments.has(classroom)) {
      weeklyLabAssignments.set(classroom, new Map());
    }
  });
  
  [...regularTeachers, ...labTeachers].forEach(teacher => {
    teacherWorkloadToday.set(teacher.name, 0);
  });
  
  // First, allocate lab periods in continuous blocks
  if (labTeachers.length > 0) {
    allocateLabPeriods(schedule, classrooms, labTeachers, periodsPerDay, currentDay, occupiedSlots, teacherWorkloadToday);
  }
  
  // Then fill remaining periods with regular subjects
  fillRemainingPeriods(schedule, classrooms, regularTeachers, periodsPerDay, occupiedSlots, classSubjects, teacherWorkloadToday);
  
  return schedule;
}

function allocateLabPeriods(
  schedule: TimeSlot[],
  classrooms: string[],
  labTeachers: Teacher[],
  periodsPerDay: number,
  currentDay: string,
  occupiedSlots: Set<string>,
  teacherWorkloadToday: Map<string, number>
) {
  classrooms.forEach(classroom => {
    // Check if this classroom should get a lab today
    const availableLab = getAvailableLabForClass(classroom, labTeachers, currentDay);
    if (!availableLab) return;
    
    // Find available continuous slots for lab (3 or 4 periods)
    const labPeriods = findContinuousSlots(periodsPerDay, occupiedSlots, classroom);
    if (labPeriods.length === 0) return;
    
    // Allocate the lab periods
    labPeriods.forEach(period => {
      schedule.push({
        period,
        subject: availableLab.subject,
        teacher: availableLab.name,
        classroom
      });
      
      occupiedSlots.add(`${period}-${classroom}`);
      teacherWorkloadToday.set(availableLab.name, (teacherWorkloadToday.get(availableLab.name) || 0) + 1);
    });
  });
}

function getAvailableLabForClass(classroom: string, labTeachers: Teacher[], currentDay: string): Teacher | null {
  const classLabAssignments = weeklyLabAssignments.get(classroom)!;
  const assignedDays = new Set(Array.from(classLabAssignments.values()));
  
  // If we've already assigned labs for the maximum number of days, don't assign more
  if (assignedDays.size >= labTeachers.length) {
    return null;
  }
  
  // If this day already has a lab for this class, don't assign another
  if (Array.from(classLabAssignments.values()).includes(currentDay)) {
    return null;
  }
  
  // Check if this classroom should get a lab on this day based on alternative day pattern
  if (!shouldAllocateLabOnDay(classroom, currentDay)) {
    return null;
  }
  
  // Check for conflicts with other classrooms on the same day
  const dayLabAllocations = dailyLabAllocations.get(currentDay)!;
  if (dayLabAllocations.size >= Math.ceil(labTeachers.length / 2)) {
    return null; // Limit labs per day to avoid conflicts
  }
  
  // Find a lab that hasn't been assigned to this class yet
  const availableLabs = labTeachers.filter(lab => 
    !classLabAssignments.has(lab.subject)
  );
  
  if (availableLabs.length === 0) return null;
  
  // Select a random lab from available ones
  const selectedLab = availableLabs[Math.floor(Math.random() * availableLabs.length)];
  
  // Mark this lab as assigned to this class on this day
  classLabAssignments.set(selectedLab.subject, currentDay);
  
  // Track this classroom as having a lab on this day
  dayLabAllocations.add(classroom);
  
  return selectedLab;
}

function shouldAllocateLabOnDay(classroom: string, currentDay: string): boolean {
  const dayIndex = DAYS.indexOf(currentDay);
  const classroomIndex = parseInt(classroom.split(' ')[1]) - 1; // Extract class number
  
  // Alternative day patterns: 
  // Class 1: Mon, Wed, Fri (0, 2, 4)
  // Class 2: Tue, Thu, Sat (1, 3, 5)
  // Class 3: Mon, Wed, Fri (0, 2, 4)
  // Class 4: Tue, Thu, Sat (1, 3, 5)
  // And so on...
  
  const pattern = classroomIndex % 2; // 0 for even classes, 1 for odd classes
  
  if (pattern === 0) {
    // Even classes: Mon, Wed, Fri
    return dayIndex % 2 === 0;
  } else {
    // Odd classes: Tue, Thu, Sat
    return dayIndex % 2 === 1;
  }
}

function findContinuousSlots(periodsPerDay: number, occupiedSlots: Set<string>, classroom: string): number[] {
  // Try to find continuous slots of 4 periods first, then 3 periods
  const slotSizes = [4, 3];
  const sessionPreference = labSessionPreferences.get(classroom) || 'forenoon';
  
  // Define session boundaries
  const forenoonEnd = Math.floor(periodsPerDay / 2);
  const afternoonStart = forenoonEnd + 1;
  
  // Determine preferred period ranges based on session
  let preferredRanges: number[][];
  if (sessionPreference === 'forenoon') {
    // Forenoon: periods 1 to forenoonEnd
    preferredRanges = [
      Array.from({ length: forenoonEnd }, (_, i) => i + 1),
      Array.from({ length: periodsPerDay - forenoonEnd }, (_, i) => afternoonStart + i)
    ];
  } else {
    // Afternoon: periods afternoonStart to periodsPerDay
    preferredRanges = [
      Array.from({ length: periodsPerDay - forenoonEnd }, (_, i) => afternoonStart + i),
      Array.from({ length: forenoonEnd }, (_, i) => i + 1)
    ];
  }
  
  for (const size of slotSizes) {
    for (const range of preferredRanges) {
      for (let i = 0; i <= range.length - size; i++) {
        const start = range[i];
        const periods = Array.from({ length: size }, (_, j) => start + j);
        
        // Check if all periods in this slot are available and within the range
        const isAvailable = periods.every(period => 
          !occupiedSlots.has(`${period}-${classroom}`) && 
          period >= 1 && 
          period <= periodsPerDay
        );
        
        if (isAvailable) {
          return periods;
        }
      }
    }
  }
  
  return [];
}

function fillRemainingPeriods(
  schedule: TimeSlot[],
  classrooms: string[],
  regularTeachers: Teacher[],
  periodsPerDay: number,
  occupiedSlots: Set<string>,
  classSubjects: Map<string, Set<string>>,
  teacherWorkloadToday: Map<string, number>
) {
  // Process each period across all classrooms
  for (let period = 1; period <= periodsPerDay; period++) {
    const usedTeachersThisPeriod = new Set<string>();
    
    // Track teachers already used in this period from lab assignments
    schedule.filter(slot => slot.period === period).forEach(slot => {
      usedTeachersThisPeriod.add(slot.teacher);
    });
    
    classrooms.forEach(classroom => {
      // Skip if this period is already occupied by a lab
      if (occupiedSlots.has(`${period}-${classroom}`)) {
        return;
      }
      
      // Get available teachers for this period and class
      let availableTeachers = regularTeachers.filter(teacher => 
        !usedTeachersThisPeriod.has(teacher.name) && 
        !classSubjects.get(classroom)?.has(teacher.subject)
      );
      
      let selectedTeacher: Teacher;
      
      if (availableTeachers.length === 0) {
        // If no teachers available, prioritize avoiding teacher conflicts
        availableTeachers = regularTeachers.filter(teacher => 
          !usedTeachersThisPeriod.has(teacher.name)
        );
        
        if (availableTeachers.length > 0) {
          availableTeachers.sort((a, b) => 
            (teacherWorkloadToday.get(a.name) || 0) - (teacherWorkloadToday.get(b.name) || 0)
          );
          selectedTeacher = availableTeachers[0];
        } else {
          // Last resort: use any teacher
          const sortedTeachers = [...regularTeachers].sort((a, b) => 
            (teacherWorkloadToday.get(a.name) || 0) - (teacherWorkloadToday.get(b.name) || 0)
          );
          selectedTeacher = sortedTeachers[0];
        }
      } else {
        // Sort by workload and select from top candidates
        availableTeachers.sort((a, b) => 
          (teacherWorkloadToday.get(a.name) || 0) - (teacherWorkloadToday.get(b.name) || 0)
        );
        
        const topCandidates = availableTeachers.slice(0, Math.min(3, availableTeachers.length));
        selectedTeacher = topCandidates[Math.floor(Math.random() * topCandidates.length)];
      }
      
      schedule.push({
        period,
        subject: selectedTeacher.subject,
        teacher: selectedTeacher.name,
        classroom
      });
      
      // Update tracking
      usedTeachersThisPeriod.add(selectedTeacher.name);
      classSubjects.get(classroom)?.add(selectedTeacher.subject);
      teacherWorkloadToday.set(selectedTeacher.name, (teacherWorkloadToday.get(selectedTeacher.name) || 0) + 1);
    });
  }
}

export function reshuffleTimetable(currentSchedule: DaySchedule[], teachers: Teacher[]): DaySchedule[] {
  // Clear all lab assignment tracking for reshuffle
  weeklyLabAssignments.clear();
  dailyLabAllocations.clear();
  labSessionPreferences.clear();
  
  // Reinitialize tracking
  const classrooms = [...new Set(currentSchedule[0].timeSlots.map(slot => slot.classroom))];
  const periodsPerDay = Math.max(...currentSchedule[0].timeSlots.map(slot => slot.period));
  
  // Initialize daily lab allocations tracking
  DAYS.forEach(day => {
    dailyLabAllocations.set(day, new Set());
  });
  
  // Initialize session preferences for classrooms (alternate between forenoon and afternoon)
  classrooms.forEach((classroom, index) => {
    labSessionPreferences.set(classroom, index % 2 === 0 ? 'forenoon' : 'afternoon');
  });
  
  return currentSchedule.map((day, dayIndex) => {
    // Separate lab and regular teachers
    const labTeachers = teachers.filter(teacher => 
      teacher.subject.toLowerCase().includes('lab')
    );
    const regularTeachers = teachers.filter(teacher => 
      !teacher.subject.toLowerCase().includes('lab')
    );
    
    return {
      ...day,
      timeSlots: generateDayScheduleWithLabs(classrooms, regularTeachers, labTeachers, periodsPerDay, day.day, dayIndex)
    };
  });
}

export function getTimeString(period: number): string {
  let currentTime = 0; // Minutes from 9:10 AM
  let currentPeriod = 1;
  
  // Calculate the start time for the requested period
  while (currentPeriod < period) {
    // Add 50 minutes for the period
    currentTime += 50;
    
    // Skip breaks and lunch
    if (currentTime >= BREAK_1_START && currentTime < BREAK_1_END) {
      currentTime = BREAK_1_END;
    } else if (currentTime >= LUNCH_START && currentTime < LUNCH_END) {
      currentTime = LUNCH_END;
    } else if (currentTime >= BREAK_2_START && currentTime < BREAK_2_END) {
      currentTime = BREAK_2_END;
    }
    
    currentPeriod++;
  }
  
  const startTime = currentTime;
  let endTime = startTime + 50;
  
  // Ensure end time doesn't overlap with breaks/lunch
  if (startTime < BREAK_1_START && endTime > BREAK_1_START) {
    endTime = BREAK_1_START;
  } else if (startTime < LUNCH_START && endTime > LUNCH_START) {
    endTime = LUNCH_START;
  } else if (startTime < BREAK_2_START && endTime > BREAK_2_START) {
    endTime = BREAK_2_START;
  }
  
  // Convert minutes to hours and minutes (starting from 9:10 AM)
  const startHour = Math.floor((9 * 60 + 10 + startTime) / 60);
  const startMinute = (9 * 60 + 10 + startTime) % 60;
  const endHour = Math.floor((9 * 60 + 10 + endTime) / 60);
  const endMinutes = (9 * 60 + 10 + endTime) % 60;
  
  return `${String(startHour).padStart(2, '0')}:${String(startMinute).padStart(2, '0')} - ${String(endHour).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
}

export function getBreakTimes() {
  return {
    morning: "10:50 - 11:10 (Break)",
    lunch: "12:50 - 13:30 (Lunch)",
    afternoon: "15:00 - 15:10 (Break)"
  };
}

export function calculateTimetableAnalytics(
  schedule: DaySchedule[], 
  teachers: Teacher[], 
  classrooms: string[], 
  periodsPerDay: number
): TimetableAnalytics {
  // Group teachers by name to combine their workloads
  const teacherMap = new Map<string, {
    teacherId: string;
    teacherName: string;
    subjects: string[];
    periodsPerDay: { [day: string]: number };
    totalPeriodsWeek: number;
    freePeriodsPerDay: { [day: string]: number };
    utilization: number;
    isOverloaded: boolean;
  }>();

  // Initialize teacher map with all unique teachers
  teachers.forEach(teacher => {
    if (!teacherMap.has(teacher.name)) {
      teacherMap.set(teacher.name, {
        teacherId: teacher.id,
        teacherName: teacher.name,
        subjects: [],
        periodsPerDay: {},
        totalPeriodsWeek: 0,
        freePeriodsPerDay: {},
        utilization: 0,
        isOverloaded: false
      });
    }
    
    // Add subject to the teacher's subjects list
    const teacherData = teacherMap.get(teacher.name)!;
    if (!teacherData.subjects.includes(teacher.subject)) {
      teacherData.subjects.push(teacher.subject);
    }
  });

  // Calculate periods per day for each teacher (combining all their subjects)
  schedule.forEach(day => {
    teacherMap.forEach((teacherData, teacherName) => {
      const teacherPeriods = day.timeSlots.filter(slot => slot.teacher === teacherName);
      teacherData.periodsPerDay[day.day] = teacherPeriods.length;
      teacherData.totalPeriodsWeek += teacherPeriods.length;
      
      // Calculate free periods (max possible periods per day - assigned periods)
      teacherData.freePeriodsPerDay[day.day] = periodsPerDay - teacherPeriods.length;
      
      // Check for overloading (more than 7 periods in a day is considered overloaded)
      if (teacherPeriods.length > 7) {
        teacherData.isOverloaded = true;
      }
    });
  });

  // Calculate utilization and convert to TeacherWorkload array
  const teacherWorkloads: TeacherWorkload[] = Array.from(teacherMap.values()).map(teacherData => {
    // Calculate utilization (percentage of total possible periods)
    const totalPossiblePeriods = schedule.length * periodsPerDay;
    teacherData.utilization = (teacherData.totalPeriodsWeek / totalPossiblePeriods) * 100;

    return {
      teacherId: teacherData.teacherId,
      teacherName: teacherData.teacherName,
      subjects: teacherData.subjects,
      periodsPerDay: teacherData.periodsPerDay,
      totalPeriodsWeek: teacherData.totalPeriodsWeek,
      freePeriodsPerDay: teacherData.freePeriodsPerDay,
      utilization: teacherData.utilization,
      isOverloaded: teacherData.isOverloaded
    };
  });

  const totalPeriods = schedule.length * periodsPerDay * classrooms.length;
  const averageUtilization = teacherWorkloads.reduce((sum, w) => sum + w.utilization, 0) / teacherWorkloads.length;
  const minimumTeachersRequired = calculateMinimumTeachers(classrooms.length, periodsPerDay);

  return {
    totalPeriods,
    teacherWorkloads,
    averageUtilization,
    minimumTeachersRequired
  };
}