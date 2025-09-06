import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Shuffle, Download, Clock, User, BookOpen, BarChart3 } from 'lucide-react';
import { DaySchedule, Teacher } from '@/types/timetable';
import { getTimeString, reshuffleTimetable, getBreakTimes, calculateTimetableAnalytics } from '@/utils/timetableGenerator';
import TeacherAnalytics from '@/components/TeacherAnalytics';

interface TimetableGridProps {
  schedule: DaySchedule[];
  teachers: Teacher[];
  classrooms: string[];
  onReshuffle: (newSchedule: DaySchedule[]) => void;
  onBackToSetup: () => void;
}

const TimetableGrid: React.FC<TimetableGridProps> = ({ 
  schedule, 
  teachers, 
  classrooms, 
  onReshuffle, 
  onBackToSetup 
}) => {
  const [showAnalytics, setShowAnalytics] = React.useState(false);
  const periodsPerDay = schedule.length > 0 ? Math.max(...schedule.map(day => day.timeSlots.length)) / classrooms.length : 0;
  
  const handleReshuffle = () => {
    const newSchedule = reshuffleTimetable(schedule, teachers);
    onReshuffle(newSchedule);
  };

  const analytics = React.useMemo(() => 
    calculateTimetableAnalytics(schedule, teachers, classrooms, periodsPerDay),
    [schedule, teachers, classrooms, periodsPerDay]
  );

  const getSubjectColor = (subject: string): string => {
    // Special styling for lab subjects
    if (subject.toLowerCase().includes('lab')) {
      return 'bg-gradient-to-r from-amber-100 to-amber-200 text-amber-900 border-amber-300 shadow-lg';
    }
    
    const colors = [
      'bg-blue-100 text-blue-800 border-blue-200',
      'bg-green-100 text-green-800 border-green-200',
      'bg-purple-100 text-purple-800 border-purple-200',
      'bg-orange-100 text-orange-800 border-orange-200',
      'bg-pink-100 text-pink-800 border-pink-200',
      'bg-indigo-100 text-indigo-800 border-indigo-200',
      'bg-teal-100 text-teal-800 border-teal-200',
      'bg-red-100 text-red-800 border-red-200',
    ];
    
    const hash = subject.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const isLabPeriod = (subject: string): boolean => {
    return subject.toLowerCase().includes('lab');
  };

  const getConsecutiveLabPeriods = (classSchedule: any[], classroom: string): Map<number, number[]> => {
    const labGroups = new Map<number, number[]>();
    let currentGroup: number[] = [];
    let groupId = 0;
    
    const sortedSchedule = [...classSchedule].sort((a, b) => a.period - b.period);
    
    for (let i = 0; i < sortedSchedule.length; i++) {
      const slot = sortedSchedule[i];
      
      if (isLabPeriod(slot.subject)) {
        if (currentGroup.length === 0 || slot.period === currentGroup[currentGroup.length - 1] + 1) {
          // Continue or start a new group
          currentGroup.push(slot.period);
        } else {
          // Start a new group
          if (currentGroup.length > 0) {
            labGroups.set(groupId++, [...currentGroup]);
          }
          currentGroup = [slot.period];
        }
      } else {
        // End current group if it exists
        if (currentGroup.length > 0) {
          labGroups.set(groupId++, [...currentGroup]);
          currentGroup = [];
        }
      }
    }
    
    // Don't forget the last group
    if (currentGroup.length > 0) {
      labGroups.set(groupId, currentGroup);
    }
    
    return labGroups;
  };


  return (
    <div className="min-h-screen bg-gradient-background p-6">
      <div className="max-w-7xl mx-auto animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-primary bg-clip-text text-transparent">
              Generated Timetable
            </h1>
            <p className="text-muted-foreground text-lg">
              {classrooms.length} classroom{classrooms.length > 1 ? 's' : ''} • {teachers.length} teacher{teachers.length > 1 ? 's' : ''} • {periodsPerDay} periods/day
            </p>
          </div>
          
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onBackToSetup}
              className="hover:bg-secondary"
            >
              Back to Setup
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="hover:bg-secondary"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              {showAnalytics ? 'Hide' : 'Show'} Analytics
            </Button>
            <Button
              onClick={handleReshuffle}
              className="bg-gradient-accent hover:opacity-90 transition-opacity shadow-accent"
            >
              <Shuffle className="w-4 h-4 mr-2" />
              Reshuffle
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-0 shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-primary rounded-lg">
                  <Clock className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Periods</p>
                  <p className="text-2xl font-bold">{schedule.length * periodsPerDay * classrooms.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-0 shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-accent rounded-lg">
                  <User className="w-6 h-6 text-accent-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Teachers</p>
                  <p className="text-2xl font-bold">{teachers.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-0 shadow-card">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-secondary rounded-lg">
                  <BookOpen className="w-6 h-6 text-secondary-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Subjects</p>
                  <p className="text-2xl font-bold">{new Set(teachers.map(t => t.subject)).size}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Break Times Info */}
        <Card className="border-0 shadow-card mb-8">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-primary flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Daily Schedule (Starting at 9:10 AM)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span className="text-sm font-medium">{getBreakTimes().morning}</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm font-medium">{getBreakTimes().lunch}</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                <span className="text-sm font-medium">{getBreakTimes().afternoon}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analytics Section */}
        {showAnalytics && (
          <TeacherAnalytics analytics={analytics} />
        )}

        {/* Timetable Grid */}
        <div className="grid gap-6">
          {schedule.map((day, dayIndex) => (
            <Card key={day.day} className={`border-0 shadow-card animate-fade-in`} style={{ animationDelay: `${dayIndex * 0.1}s` }}>
              <CardHeader className="pb-4">
                <CardTitle className="text-xl font-semibold text-primary">
                  {day.day}
                </CardTitle>
              </CardHeader>
              <CardContent>
                        <div className="space-y-4">
                          {classrooms.map(classroom => {
                            const classSchedule = day.timeSlots.filter(slot => slot.classroom === classroom).sort((a, b) => a.period - b.period);
                            
                            return (
                              <div key={classroom} className="bg-muted/30 rounded-lg p-4">
                                <h4 className="font-medium mb-3 text-foreground">{classroom}</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                                  {classSchedule.map((slot, index) => {
                                    const isLab = isLabPeriod(slot.subject);
                                    
                                    return (
                                      <div
                                        key={`${slot.period}-${slot.classroom}`}
                                        className={`relative p-3 rounded-lg border transition-all duration-200 hover:scale-105 hover:shadow-md ${
                                          getSubjectColor(slot.subject)
                                        } ${isLab ? 'ring-2 ring-amber-400' : ''}`}
                                      >
                                        <div className="flex items-center justify-between mb-2">
                                          <Badge variant="outline" className="text-xs font-medium bg-background/50">
                                            Period {slot.period}
                                          </Badge>
                                          <span className="text-xs font-medium opacity-75">
                                            {getTimeString(slot.period)}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 mb-1">
                                          {isLab && (
                                            <div className="w-2 h-2 bg-amber-600 rounded-full animate-pulse"></div>
                                          )}
                                          <h5 className="font-semibold text-sm truncate flex-1" title={slot.subject}>
                                            {slot.subject}
                                          </h5>
                                        </div>
                                        <p className="text-xs opacity-75 truncate" title={slot.teacher}>
                                          {slot.teacher}
                                        </p>
                                        {isLab && (
                                          <div className="absolute -top-1 -right-1 bg-amber-600 text-white text-xs px-1 py-0.5 rounded-full font-bold text-[10px]">
                                            LAB
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-muted-foreground">
            Need changes? Click <strong>Reshuffle</strong> to generate a new arrangement, or go <strong>Back to Setup</strong> to modify your parameters.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TimetableGrid;