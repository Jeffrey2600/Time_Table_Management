import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BarChart3, Users, Clock, TrendingUp, AlertTriangle } from 'lucide-react';
import { TimetableAnalytics } from '@/types/timetable';

interface TeacherAnalyticsProps {
  analytics: TimetableAnalytics;
}

const TeacherAnalytics: React.FC<TeacherAnalyticsProps> = ({ analytics }) => {
  const { teacherWorkloads, averageUtilization, totalPeriods, minimumTeachersRequired } = analytics;

  const getUtilizationColor = (utilization: number) => {
    if (utilization >= 80) return 'text-red-600';
    if (utilization >= 60) return 'text-orange-600';
    if (utilization >= 40) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getUtilizationBadgeVariant = (utilization: number, isOverloaded: boolean): "default" | "secondary" | "destructive" | "outline" => {
    if (isOverloaded || utilization >= 80) return 'destructive';
    if (utilization >= 60) return 'default';
    return 'secondary';
  };

  return (
    <div className="space-y-6">
      {/* Analytics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-primary rounded-lg">
                <BarChart3 className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Total Periods</p>
                <p className="text-lg font-bold">{totalPeriods}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-accent rounded-lg">
                <Users className="w-4 h-4 text-accent-foreground" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Min Teachers Req.</p>
                <p className="text-lg font-bold">{minimumTeachersRequired}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-secondary rounded-lg">
                <TrendingUp className="w-4 h-4 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Avg Utilization</p>
                <p className="text-lg font-bold">{averageUtilization.toFixed(1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-primary rounded-lg">
                <Clock className="w-4 h-4 text-primary-foreground" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">Active Teachers</p>
                <p className="text-lg font-bold">{teacherWorkloads.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Teacher Workload Details */}
      <Card className="border-0 shadow-card">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-primary flex items-center gap-2">
            <Users className="w-5 h-5" />
            Teacher Workload Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teacherWorkloads.map((workload) => (
              <div key={workload.teacherId} className={`p-4 rounded-lg ${workload.isOverloaded ? 'bg-red-50 border border-red-200' : 'bg-muted/30'}`}>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{workload.teacherName}</h4>
                      {workload.isOverloaded && (
                        <Badge variant="destructive" className="text-xs">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Overloaded
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {workload.subjects.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getUtilizationBadgeVariant(workload.utilization, workload.isOverloaded)}>
                      {workload.utilization.toFixed(1)}% Utilized
                    </Badge>
                    <span className="text-sm font-medium">
                      {workload.totalPeriodsWeek} periods/week
                    </span>
                  </div>
                </div>
                
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Workload Distribution</span>
                    <span>{workload.utilization.toFixed(1)}%</span>
                  </div>
                  <Progress 
                    value={workload.utilization} 
                    className={`h-2 ${workload.isOverloaded ? '[&>div]:bg-red-500' : ''}`} 
                  />
                </div>

                <div className="grid grid-cols-6 gap-2 text-xs">
                  {Object.entries(workload.periodsPerDay).map(([day, periods]) => {
                    const freePeriods = workload.freePeriodsPerDay[day];
                    const isDayOverloaded = freePeriods < 0;
                    
                    return (
                      <div key={day} className={`text-center p-2 rounded ${isDayOverloaded ? 'bg-red-100' : ''}`}>
                        <div className="font-medium text-muted-foreground">{day.slice(0, 3)}</div>
                        <div className="mt-1">
                          <span className={`font-bold ${isDayOverloaded ? 'text-red-600' : ''}`}>
                            {periods}
                          </span> periods
                        </div>
                        <div className={`text-xs ${isDayOverloaded ? 'text-red-600 font-medium' : 'text-muted-foreground'}`}>
                          {isDayOverloaded ? `${Math.abs(freePeriods)} over` : `${freePeriods} free`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TeacherAnalytics;