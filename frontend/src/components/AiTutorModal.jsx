import React,{useState}from"react";
import{Bot,Send,X}from"lucide-react";
import api from"../api/axios";
export default function AiTutorModal({open,onClose,materialId}){
 const[q,setQ]=useState(""),[answer,setAnswer]=useState(""),[busy,setBusy]=useState(false);
 if(!open)return null;
 async function ask(){if(!q.trim())return;setBusy(true);try{setAnswer((await api.post("/ai/tutor",{prompt:q,material_id:materialId})).data.answer);setQ("")}catch(e){setAnswer(e.response?.data?.message||"AI service error. Check backend and Gemini API key.")}finally{setBusy(false)}}
 return <div className="fixed inset-0 z-50 bg-slate-950/60 grid place-items-center p-4"><div className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl">
  <div className="dark-panel text-white p-5 flex justify-between"><div className="flex gap-2 items-center"><Bot/><b>AI Tutor</b></div><button onClick={onClose}><X/></button></div>
  <div className="h-80 overflow-y-auto bg-slate-50 p-5">{answer?<div className="bg-white rounded-2xl p-4 whitespace-pre-wrap leading-7">{answer}</div>:<div className="h-full grid place-items-center text-slate-400">Ask your doubt...</div>}</div>
  <div className="p-4 flex gap-2"><input className="flex-1 border rounded-xl p-3" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==="Enter"&&ask()} placeholder="Explain neural networks simply..."/><button className="btn bg-slate-900 text-white" onClick={ask} disabled={busy}>{busy?"...":<Send/>}</button></div>
 </div></div>
}
