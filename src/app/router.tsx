import { createBrowserRouter } from 'react-router-dom';
import { App } from '@/app/App';
import { DesignSystemPage } from '@/features/design-system/DesignSystemPage';
import { SemesterEditorPage } from '@/features/semesters/pages/SemesterEditorPage';
import { SemesterSelectionPage } from '@/features/semesters/pages/SemesterSelectionPage';
import { SemesterWorkspacePage } from '@/features/semesters/pages/SemesterWorkspacePage';
import { CourseTypeEditorPage } from '@/features/course-types/pages/CourseTypeEditorPage';
import { CourseTypesPage } from '@/features/course-types/pages/CourseTypesPage';
import { semesterCourseTypesLoader } from '@/features/course-types/pages/semesterCourseTypesLoader';
import { SubjectEditorPage } from '@/features/subjects/pages/SubjectEditorPage';
import { SubjectWorkspacePage } from '@/features/subjects/pages/SubjectWorkspacePage';
import { semesterSubjectsLoader } from '@/features/subjects/pages/semesterSubjectsLoader';
import { ComponentEditorPage } from '@/features/subject-components/pages/ComponentEditorPage';
import { subjectComponentsLoader } from '@/features/subject-components/pages/subjectComponentsLoader';
import { componentSyllabusLoader } from '@/features/syllabus/pages/componentSyllabusLoader';
import { ComponentSyllabusPage } from '@/features/syllabus/pages/ComponentSyllabusPage';
import { SemesterTasksPage } from '@/features/tasks/pages/SemesterTasksPage';
import { TaskEditorPage } from '@/features/tasks/pages/TaskEditorPage';
import { semesterTasksLoader } from '@/features/tasks/pages/semesterTasksLoader';
import { SemesterAssessmentsPage } from '@/features/assessments/pages/SemesterAssessmentsPage';
import { AssessmentEditorPage } from '@/features/assessments/pages/AssessmentEditorPage';
import { AssessmentDetailsPage } from '@/features/assessments/pages/AssessmentDetailsPage';
import { semesterAssessmentsLoader } from '@/features/assessments/pages/semesterAssessmentsLoader';
import { DashboardPage } from '@/features/intelligence/pages/DashboardPage';
import { MattersPage } from '@/features/intelligence/pages/MattersPage';
import { GradingSettingsPage } from '@/features/performance/pages/GradingSettingsPage';
import { DrivePage } from '@/features/drive/DrivePage';
import { JournalPage } from '@/features/journal/JournalPage';
import { RoadmapPage } from '@/features/roadmap/RoadmapPage';
import { SemesterPerformancePage } from '@/features/performance/pages/SemesterPerformancePage';
import { semesterPerformanceLoader } from '@/features/performance/pages/semesterPerformanceLoader';

export const router = createBrowserRouter([
  { path: '/', element: <App /> },
  { path: '/dashboard', element: <DashboardPage /> },
  { path: '/matters', element: <MattersPage /> },
  { path: '/drive', element: <DrivePage /> },
  { path: '/journal', element: <JournalPage /> },
  { path: '/roadmap', element: <RoadmapPage /> },
  { path: '/semesters', element: <SemesterSelectionPage /> },
  { path: '/semesters/new', element: <SemesterEditorPage /> },
  { path: '/semesters/:semesterId/edit', element: <SemesterEditorPage /> },
  {
    path: '/semesters/:semesterId',
    loader: semesterSubjectsLoader,
    element: <SemesterWorkspacePage />,
  },
  {
    path: '/semesters/:semesterId/tasks',
    loader: semesterTasksLoader,
    element: <SemesterTasksPage />,
  },
  {
    path: '/semesters/:semesterId/tasks/new',
    loader: semesterTasksLoader,
    element: <TaskEditorPage />,
  },
  {
    path: '/semesters/:semesterId/tasks/:taskId/edit',
    loader: semesterTasksLoader,
    element: <TaskEditorPage />,
  },
  {
    path: '/semesters/:semesterId/assessments',
    loader: semesterAssessmentsLoader,
    element: <SemesterAssessmentsPage />,
  },
  {
    path: '/semesters/:semesterId/assessments/new',
    loader: semesterAssessmentsLoader,
    element: <AssessmentEditorPage />,
  },
  {
    path: '/semesters/:semesterId/assessments/:assessmentId/edit',
    loader: semesterAssessmentsLoader,
    element: <AssessmentEditorPage />,
  },
  {
    path: '/semesters/:semesterId/assessments/:assessmentId',
    loader: semesterAssessmentsLoader,
    element: <AssessmentDetailsPage />,
  },
  {
    path: '/semesters/:semesterId/performance',
    loader: semesterPerformanceLoader,
    element: <SemesterPerformancePage />,
  },
  {
    path: '/semesters/:semesterId/subjects/new',
    loader: semesterSubjectsLoader,
    element: <SubjectEditorPage />,
  },
  {
    path: '/semesters/:semesterId/subjects/:subjectId/edit',
    loader: semesterSubjectsLoader,
    element: <SubjectEditorPage />,
  },
  {
    path: '/semesters/:semesterId/subjects/:subjectId/components/new',
    loader: subjectComponentsLoader,
    element: <ComponentEditorPage />,
  },
  {
    path: '/semesters/:semesterId/subjects/:subjectId/components/:componentId',
    loader: componentSyllabusLoader,
    element: <ComponentSyllabusPage />,
  },
  {
    path: '/semesters/:semesterId/subjects/:subjectId/components/:componentId/edit',
    loader: subjectComponentsLoader,
    element: <ComponentEditorPage />,
  },
  {
    path: '/semesters/:semesterId/subjects/:subjectId',
    loader: subjectComponentsLoader,
    element: <SubjectWorkspacePage />,
  },
  {
    path: '/semesters/:semesterId/course-types',
    loader: semesterCourseTypesLoader,
    element: <CourseTypesPage />,
  },
  {
    path: '/semesters/:semesterId/course-types/new',
    loader: semesterCourseTypesLoader,
    element: <CourseTypeEditorPage />,
  },
  {
    path: '/semesters/:semesterId/course-types/:courseTypeId/edit',
    loader: semesterCourseTypesLoader,
    element: <CourseTypeEditorPage />,
  },
  { path: '/design-system', element: <DesignSystemPage /> },
  { path: '/settings/grading', element: <GradingSettingsPage /> },
]);
