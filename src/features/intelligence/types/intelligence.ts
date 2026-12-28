export interface SemesterTarget { semesterId: string; targetSgpa: number; updatedAt: string; }
export interface KeyEvent { id: string; title: string; deadline: string; note?: string; world: 'academics' | 'actual-work'; done?: boolean; createdAt: string; }
export interface MatterCheckIn { date: string; score: number; note?: string; }
export interface MatterAttribute { id: string; segment: string; name: string; note?: string; checkIns: MatterCheckIn[]; }
export const DEFAULT_MATTERS: MatterAttribute[] = [
  { id: 'faith', segment: 'Faith', name: 'Faith & prayer', checkIns: [] },
  { id: 'family', segment: 'Family', name: 'Family', checkIns: [] },
  { id: 'health', segment: 'Health', name: 'Health & sleep', checkIns: [] },
  { id: 'work', segment: 'Meaningful work', name: 'Meaningful work', checkIns: [] },
  { id: 'character', segment: 'Character', name: 'Character & discipline', checkIns: [] },
  { id: 'knowledge', segment: 'Knowledge', name: 'Knowledge beyond syllabus', checkIns: [] },
];
