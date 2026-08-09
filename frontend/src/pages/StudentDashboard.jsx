import React,{useEffect,useState}from"react";
import{Link}from"react-router-dom";
import{Bot,BookOpen,ChartNoAxesCombined,FileQuestion,Sparkles,UserPlus}from"lucide-react";
import api from"../api/axios";
import AiTutorModal from"../components/AiTutorModal";
export default function StudentDashboard(){
 const[courses,setCourses]=useState([]),[stats,setStats]=useState({}),[open,setOpen]=useState(false),[msg,setMsg]=useState("");
 const load=()=>{api.get("/courses").then(r=>setCourses(r.data));api.get("/analytics").then(r=>setStats(r.data))};useEffect(load,[]);
 async function enroll(id){try{await api.post(`/courses/${id}/enroll`);setMsg("Course enrolled!");load()}catch(e){setMsg(e.response?.data?.message||"Enrollment failed")}}
 const cards=[["Quizzes",stats.quizzes,FileQuestion],["Avg Score",(stats.average_score||0)+"%",ChartNoAxesCombined],["Submissions",stats.submissions,BookOpen],["AI Sessions",stats.ai_sessions,Sparkles]];
 return <div className="bg-slate-50 min-h-screen"><main className="max-w-7xl mx-auto p-5 py-8"><div className="dark-panel rounded-3xl p-8 text-white flex flex-wrap justify-between gap-5"><div><p className="text-cyan-200 text-sm">STUDENT WORKSPACE</p><h1 className="text-4xl font-black mt-2">Your learning, upgraded.</h1><p className="text-slate-300 mt-2">Study with your materials and AI Tutor.</p></div><button className="btn bg-cyan-300 text-slate-950 h-fit" onClick={()=>setOpen(true)}><Bot className="inline"/> Open AI Tutor</button></div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">{cards.map(([title,value,Icon])=><div className="card" key={title}><Icon className="text-violet-600"/><b className="block text-2xl mt-4">{value||0}</b><span className="text-sm text-slate-500">{title}</span></div>)}</div>
 {msg&&<p className="mt-5 bg-emerald-50 text-emerald-700 p-3 rounded-xl">{msg}</p>}
 <h2 className="text-2xl font-black mt-10">Courses</h2><div className="grid md:grid-cols-3 gap-5 mt-4">{courses.map(c=><div className="card" key={c.id}><div className="h-28 rounded-2xl dark-panel text-white p-4"><small className="text-cyan-200">{c.code}</small><h3 className="font-bold mt-5">{c.title}</h3></div><p className="text-sm text-slate-500 mt-4">{c.description||"Explore your course."}</p><small>{c.material_count} materials · {c.assignment_count} assignments</small><div className="flex gap-2 mt-4">{c.enrolled?<Link className="btn bg-slate-900 text-white" to={`/course/${c.id}`}>Open Course</Link>:<button className="btn bg-cyan-100" onClick={()=>enroll(c.id)}><UserPlus size={16} className="inline"/> Enroll</button>}</div></div>)}</div></main><AiTutorModal open={open} onClose={()=>setOpen(false)}/></div>}
