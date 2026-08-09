import React from"react";
import{Routes,Route,Navigate}from"react-router-dom";
import Navbar from"./components/Navbar";
import ProtectedRoute from"./components/ProtectedRoute";
import{useAuth}from"./context/AuthContext";
import LandingPage from"./pages/LandingPage";
import Login from"./pages/Login";
import Register from"./pages/Register";
import StudentDashboard from"./pages/StudentDashboard";
import FacultyDashboard from"./pages/FacultyDashboard";
import CourseDetail from"./pages/CourseDetail";
import AiQuizGenerator from"./pages/AiQuizGenerator";
import AiFlashcards from"./pages/AiFlashcards";
import AnalyticsPage from"./pages/AnalyticsPage";
import AssignmentsPage from"./pages/AssignmentsPage";
import QuizzesPage from"./pages/QuizzesPage";
import MaterialViewer from"./pages/MaterialViewer";
function Dashboard(){const{user}=useAuth();return user?.role==="faculty"?<FacultyDashboard/>:<StudentDashboard/>}
export default function App(){return <><Navbar/><Routes>
<Route path="/" element={<LandingPage/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
<Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/>
<Route path="/course/:id" element={<ProtectedRoute><CourseDetail/></ProtectedRoute>}/>
<Route path="/ai-quiz" element={<ProtectedRoute><AiQuizGenerator/></ProtectedRoute>}/>
<Route path="/flashcards" element={<ProtectedRoute><AiFlashcards/></ProtectedRoute>}/>
<Route path="/analytics" element={<ProtectedRoute><AnalyticsPage/></ProtectedRoute>}/>
<Route path="/assignments" element={<ProtectedRoute><AssignmentsPage/></ProtectedRoute>}/>
<Route path="/quizzes" element={<ProtectedRoute><QuizzesPage/></ProtectedRoute>}/>
<Route path="/materials" element={<ProtectedRoute><MaterialViewer/></ProtectedRoute>}/>
<Route path="*" element={<Navigate to="/" replace/>}/>
</Routes></>}
