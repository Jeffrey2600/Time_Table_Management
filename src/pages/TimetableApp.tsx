import React, { useState } from 'react';
import SetupForm from '@/components/SetupForm';
import TimetableGrid from '@/components/TimetableGrid';
import { SetupFormData, DaySchedule } from '@/types/timetable';
import { generateTimetable } from '@/utils/timetableGenerator';

const TimetableApp: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<'setup' | 'timetable'>('setup');
  const [formData, setFormData] = useState<SetupFormData | null>(null);
  const [schedule, setSchedule] = useState<DaySchedule[]>([]);

  const handleSetupComplete = (data: SetupFormData) => {
    setFormData(data);
    const generatedSchedule = generateTimetable(data);
    setSchedule(generatedSchedule);
    setCurrentStep('timetable');
  };

  const handleReshuffle = (newSchedule: DaySchedule[]) => {
    setSchedule(newSchedule);
  };

  const handleBackToSetup = () => {
    setCurrentStep('setup');
  };

  const classrooms = formData 
    ? Array.from({ length: formData.numClassrooms }, (_, i) => `Class ${i + 1}`)
    : [];

  if (currentStep === 'setup') {
    return <SetupForm onSubmit={handleSetupComplete} />;
  }

  if (currentStep === 'timetable' && formData) {
    return (
      <TimetableGrid
        schedule={schedule}
        teachers={formData.teachers}
        classrooms={classrooms}
        onReshuffle={handleReshuffle}
        onBackToSetup={handleBackToSetup}
      />
    );
  }

  return null;
};

export default TimetableApp;