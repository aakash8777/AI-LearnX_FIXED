import React from"react";
import{Link,useNavigate}from"react-router-dom";
import{BrainCircuit,LogOut,Sparkles}from"lucide-react";
import{useAuth}from"../context/AuthContext";
export default function Navbar(){
 const{user,logout}=useAuth(),nav=useNavigate();
 return <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b">
  <div className="max-w-7xl mx-auto px-5 py-3 flex justify-between items-center">
   <Link to="/" className="flex items-center gap-2 text-xl font-black"><span className="bg-slate-950 text-cyan-300 p-2 rounded-xl"><BrainCircuit/></span>AI-<span className="gradient-text">LearnX</span></Link>
   {user?<div className="flex items-center gap-3">
    <Link className="hidden md:block font-semibold" to="/dashboard">Dashboard</Link>
    <Link className="hidden md:block font-semibold" to="/analytics">Analytics</Link>
    {user.role==="student"&&<><Link className="hidden lg:block font-semibold" to="/assignments">Assignments</Link><Link className="hidden lg:block font-semibold" to="/quizzes">Quizzes</Link></>}
    <span className="bg-slate-100 rounded-full px-3 py-2 text-sm">{user.name} · {user.role}</span>
    <button className="btn bg-slate-900 text-white" onClick={()=>{logout();nav("/")}}><LogOut size={16}/></button>
   </div>:<Link to="/login" className="btn bg-slate-900 text-white">Get Started <Sparkles className="inline" size={16}/></Link>}
  </div>
 </header>
}
