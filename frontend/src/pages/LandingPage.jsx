import React from"react";
import{Link}from"react-router-dom";
import{BrainCircuit,Sparkles,FileText,BarChart3,MessageCircle}from"lucide-react";
export default function LandingPage(){return <main>
 <section className="dark-panel text-white"><div className="max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-10 items-center">
  <div><p className="text-cyan-300 font-bold">AI-POWERED LEARNING MANAGEMENT SYSTEM</p><h1 className="text-5xl md:text-7xl font-black mt-4">Learn smarter.<br/><span className="text-cyan-300">Grow faster.</span></h1><p className="text-slate-300 text-lg mt-6 max-w-xl">A complete learning workspace for students and faculty with AI tutoring, materials, assignments, quizzes, flashcards and analytics.</p><div className="flex gap-3 mt-8"><Link className="btn bg-cyan-300 text-slate-950" to="/register">Create account <Sparkles className="inline"/></Link><Link className="btn border border-slate-500" to="/login">Login</Link></div></div>
  <div className="bg-white/10 rounded-3xl p-8 border border-white/10"><BrainCircuit size={70} className="text-cyan-300"/><h2 className="text-3xl font-black mt-6">AI-LearnX</h2><p className="text-slate-300 mt-3">One platform for teaching, studying and measuring progress.</p></div>
 </div></section>
 <section className="max-w-7xl mx-auto px-6 py-16 grid md:grid-cols-4 gap-5">{[[FileText,"Materials","Upload and study course notes."],[MessageCircle,"AI Tutor","Ask doubts with AI assistance."],[Sparkles,"AI Quizzes","Generate practice questions."],[BarChart3,"Analytics","Track learning progress."]].map(([I,t,d])=><div className="card" key={t}><I className="text-violet-600"/><h3 className="font-bold text-xl mt-4">{t}</h3><p className="text-slate-500 mt-2">{d}</p></div>)}</section>
 </main>}
