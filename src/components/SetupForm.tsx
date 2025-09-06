import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, GraduationCap, Users, Clock } from 'lucide-react';
import { Teacher, SetupFormData } from '@/types/timetable';
import { calculateMinimumTeachers } from '@/utils/timetableGenerator';

interface SetupFormProps {
  onSubmit: (data: SetupFormData) => void;
}

const SetupForm: React.FC<SetupFormProps> = ({ onSubmit }) => {
  const [step, setStep] = useState(1);
  const [numClassrooms, setNumClassrooms] = useState(1);
  const [teachers, setTeachers] = useState<Teacher[]>([
    { id: '1', name: '', subject: '' }
  ]);
  const [periodsPerDay, setPeriodsPerDay] = useState(6);

  const addTeacher = () => {
    const newId = (teachers.length + 1).toString();
    setTeachers([...teachers, { id: newId, name: '', subject: '' }]);
  };

  const removeTeacher = (id: string) => {
    if (teachers.length > 1) {
      setTeachers(teachers.filter(teacher => teacher.id !== id));
    }
  };

  const updateTeacher = (id: string, field: 'name' | 'subject', value: string) => {
    setTeachers(teachers.map(teacher => 
      teacher.id === id ? { ...teacher, [field]: value } : teacher
    ));
  };

  const handleSubmit = () => {
    const validTeachers = teachers.filter(t => t.name.trim() && t.subject.trim());
    if (validTeachers.length === 0) return;
    
    onSubmit({
      numClassrooms,
      teachers: validTeachers,
      periodsPerDay
    });
  };

  const isFormValid = () => {
    const validTeachers = teachers.filter(t => t.name.trim() && t.subject.trim());
    const minRequired = calculateMinimumTeachers(numClassrooms, periodsPerDay);
    return numClassrooms > 0 && 
           validTeachers.length >= minRequired && 
           periodsPerDay > 0;
  };

  const getMinimumTeachers = () => calculateMinimumTeachers(numClassrooms, periodsPerDay);
  const getValidTeachers = () => teachers.filter(t => t.name.trim() && t.subject.trim());

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl animate-fade-in-scale">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
            Timetable Generator
          </h1>
          <p className="text-muted-foreground text-lg">
            Create perfect schedules for your educational institution
          </p>
        </div>

        {step === 1 && (
          <Card className="shadow-elevated border-0">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-gradient-primary rounded-full flex items-center justify-center mb-4">
                <Users className="w-8 h-8 text-primary-foreground" />
              </div>
              <CardTitle className="text-2xl">Setup Classrooms</CardTitle>
              <CardDescription className="text-base">
                How many classrooms need scheduling?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="classrooms" className="text-base font-medium">
                  Number of Classrooms
                </Label>
                <Input
                  id="classrooms"
                  type="number"
                  min="1"
                  max="50"
                  value={numClassrooms}
                  onChange={(e) => setNumClassrooms(Math.max(1, parseInt(e.target.value) || 1))}
                  className="text-lg py-3"
                />
              </div>
              <Button 
                onClick={() => setStep(2)}
                className="w-full py-3 text-lg bg-gradient-primary hover:opacity-90 transition-opacity"
                disabled={numClassrooms < 1}
              >
                Continue to Teachers
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card className="shadow-elevated border-0">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-gradient-accent rounded-full flex items-center justify-center mb-4">
                <GraduationCap className="w-8 h-8 text-accent-foreground" />
              </div>
              <CardTitle className="text-2xl">Add Teachers</CardTitle>
              <CardDescription className="text-base">
                Add teachers and their subjects. Lab subjects will be allocated in continuous 3-4 period blocks.
                <div className="mt-2 p-3 bg-muted/50 rounded-lg">
                  <p className="text-sm font-medium text-foreground">
                    Minimum teachers required: <span className="text-primary font-bold">{getMinimumTeachers()}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Based on {numClassrooms} classroom{numClassrooms > 1 ? 's' : ''} and {periodsPerDay} periods per day
                  </p>
                </div>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 max-h-80 overflow-y-auto">
                {teachers.map((teacher, index) => (
                  <div key={teacher.id} className="flex gap-3 items-end p-4 bg-secondary/50 rounded-lg">
                    <div className="flex-1 space-y-2">
                      <Label className="text-sm font-medium">Teacher Name</Label>
                      <Input
                        placeholder={`Teacher ${index + 1}`}
                        value={teacher.name}
                        onChange={(e) => updateTeacher(teacher.id, 'name', e.target.value)}
                        className="bg-background"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <Label className="text-sm font-medium">Subject</Label>
                        <Input
                          placeholder="Mathematics"
                          value={teacher.subject}
                          onChange={(e) => updateTeacher(teacher.id, 'subject', e.target.value)}
                          className="bg-background"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          💡 Add "Lab" in subject name for lab periods (e.g., "Computer Lab", "Physics Lab")
                        </p>
                    </div>
                    {teachers.length > 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeTeacher(teacher.id)}
                        className="p-2 hover:bg-destructive hover:text-destructive-foreground"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              
              <Button
                variant="outline"
                onClick={addTeacher}
                className="w-full border-dashed border-2"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Another Teacher
              </Button>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  className="flex-1 bg-gradient-accent hover:opacity-90 transition-opacity"
                  disabled={getValidTeachers().length < getMinimumTeachers()}
                >
                  Continue
                </Button>
              </div>
              
              {getValidTeachers().length < getMinimumTeachers() && (
                <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive font-medium">
                    ⚠️ Insufficient Teachers: You need at least {getMinimumTeachers()} teachers but only have {getValidTeachers().length}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card className="shadow-elevated border-0">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-gradient-secondary rounded-full flex items-center justify-center mb-4">
                <Clock className="w-8 h-8 text-secondary-foreground" />
              </div>
              <CardTitle className="text-2xl">Schedule Settings</CardTitle>
              <CardDescription className="text-base">
                Configure the daily schedule
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="periods" className="text-base font-medium">
                  Number of Periods Per Day
                </Label>
                <Input
                  id="periods"
                  type="number"
                  min="1"
                  max="12"
                  value={periodsPerDay}
                  onChange={(e) => setPeriodsPerDay(Math.max(1, parseInt(e.target.value) || 1))}
                  className="text-lg py-3"
                />
                <p className="text-sm text-muted-foreground">
                  Recommended: 6-8 periods for optimal scheduling
                </p>
              </div>

              <div className="bg-secondary/30 p-4 rounded-lg space-y-2">
                <h3 className="font-medium">Summary:</h3>
                <p className="text-sm">• {numClassrooms} classroom{numClassrooms > 1 ? 's' : ''}</p>
                <p className="text-sm">• {getValidTeachers().length} teacher{getValidTeachers().length > 1 ? 's' : ''} (min: {getMinimumTeachers()})</p>
                <p className="text-sm">• {periodsPerDay} periods per day</p>
                <p className="text-sm">• 6 days schedule</p>
                <p className="text-sm">• {getValidTeachers().length * periodsPerDay * 6} total teacher-periods per week</p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setStep(2)}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSubmit}
                  className="flex-1 bg-gradient-primary hover:opacity-90 transition-opacity text-lg py-3"
                  disabled={!isFormValid()}
                >
                  Generate Timetable
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SetupForm;