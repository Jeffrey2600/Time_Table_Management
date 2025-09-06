# Lab Allocation Algorithm Modifications

## Summary of Changes

The lab allocation algorithm has been modified to address the following requirements:

1. **Session Distribution**: Labs are now allocated in both forenoon and afternoon sessions
2. **Alternative Days**: Labs are allocated on alternative days (e.g., Mon, Wed, Fri) instead of continuous days
3. **Conflict Prevention**: Ensures no conflicts when allocating labs for different classrooms on the same day

## Technical Implementation

### 1. New Tracking Variables

Added three new global tracking variables in `timetableGenerator.ts`:

```typescript
let dailyLabAllocations: Map<string, Set<string>> = new Map(); // day -> Set of classrooms with labs
let labSessionPreferences: Map<string, 'forenoon' | 'afternoon'> = new Map(); // classroom -> preferred session
```

### 2. Session Distribution Logic

- **Classroom Assignment**: Even-numbered classrooms (Class 1, Class 3, etc.) prefer forenoon sessions
- **Odd-numbered classrooms** (Class 2, Class 4, etc.) prefer afternoon sessions
- **Fallback**: If preferred session is full, falls back to the other session

### 3. Alternative Day Pattern

Implemented `shouldAllocateLabOnDay()` function:
- **Even classes** (Class 1, 3, 5...): Get labs on Mon, Wed, Fri (days 0, 2, 4)
- **Odd classes** (Class 2, 4, 6...): Get labs on Tue, Thu, Sat (days 1, 3, 5)

### 4. Conflict Prevention

- **Daily Limit**: Limits the number of labs per day to prevent conflicts
- **Classroom Tracking**: Tracks which classrooms have labs on each day
- **Teacher Availability**: Ensures lab teachers are not double-booked

### 5. Enhanced Slot Finding

Modified `findContinuousSlots()` function:
- **Session-Aware**: Prioritizes slots in the preferred session
- **Flexible Periods**: Still supports both 3 and 4 period lab blocks
- **Fallback Logic**: Falls back to other session if preferred session is full

## Expected Behavior

### Before Changes:
- Labs allocated in morning sessions only
- Continuous days (Mon, Tue, Wed)
- Potential conflicts between classrooms

### After Changes:
- Labs distributed between forenoon and afternoon sessions
- Alternative day pattern (Mon, Wed, Fri / Tue, Thu, Sat)
- No conflicts between different classrooms on the same day
- Better resource utilization and scheduling flexibility

## Testing

To test the modifications:

1. Start the development server: `npm run dev`
2. Navigate to the application
3. Set up a timetable with multiple classrooms and lab subjects
4. Verify that:
   - Labs appear in both forenoon and afternoon sessions
   - Different classrooms have labs on alternative days
   - No conflicts occur between classrooms on the same day
   - Lab periods are still continuous (3-4 periods)

## Code Changes Made

1. **Added new tracking variables** for session preferences and daily allocations
2. **Modified `generateTimetable()`** to initialize new tracking systems
3. **Enhanced `getAvailableLabForClass()`** with alternative day logic and conflict prevention
4. **Added `shouldAllocateLabOnDay()`** function for alternative day patterns
5. **Updated `findContinuousSlots()`** to be session-aware
6. **Modified `reshuffleTimetable()`** to reset all tracking variables

The algorithm now provides more balanced and conflict-free lab scheduling while maintaining the educational requirements for continuous lab periods.
