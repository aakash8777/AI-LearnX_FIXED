import React,{useEffect,useState}from"react";
import{Link,useParams}from"react-router-dom";
import{ArrowLeft,Bot,ClipboardList,FileText,Sparkles}from"lucide-react";
import api from"../api/axios";
import AiTutorModal from"../components/AiTutorModal";
export default function CourseDetail(){
 const{id}=useParams(),[data,setData]=useState(null),[open,setOpen]=useState(false),[materialId,setMaterialId]=useState(null),[summary,setSummary]=useState(""),[answer,setAnswer]=useState({});
 useEffect(()=>{api.get(`/courses/${id}`).then(r=>setData(r.data))},[id]);
 async function summarize(mid){setSummary("Generating summary...");try{setSummary((await api.post("/ai/summarize",{material_id:mid})).data.summary)}catch(e){setSummary(e.response?.data?.message||"Summary failed")}}
 if(!data)return <div className="p-10">Loading...</div>;
 return <main className="max-w-6xl mx-auto p-5 py-8"><Link to="/dashboard" className="flex gap-2 text-sm font-bold text-slate-500"><ArrowLeft size={16}/>Back</Link>
  <div className="dark-panel text-white rounded-3xl p-8 mt-5"><span className="text-cyan-200">{data.course.code}</span><h1 className="text-4xl font-black mt-2">{data.course.title}</h1><p className="text-slate-300 mt-3">{data.course.description}</p></div>
  <div className="grid md:grid-cols-2 gap-5 mt-6"><section className="card"><h2 className="font-black text-xl"><FileText className="inline"/> Materials</h2>{data.materials.map(m=><div className="bg-slate-50 p-4 rounded-xl mt-3" key={m.id}><a target="_blank" rel="noreferrer" href={`http://localhost:5000${m.file_url}`} className="font-bold text-violet-700">{m.title}</a><p className="text-xs text-slate-500">{m.filename}</p><div className="flex gap-2 mt-3"><button className="btn bg-white border" onClick={()=>{setMaterialId(m.id);setOpen(true)}}><Bot size={16} className="inline"/> Ask AI</button><button className="btn bg-white border" onClick={()=>summarize(m.id)}><Sparkles size={16} className="inline"/> Summary</button></div></div>)}{!data.materials.length&&<p className="text-slate-500 mt-3">No materials yet.</p>}
  {summary&&<div className="mt-4 bg-violet-50 p-4 rounded-xl whitespace-pre-wrap"><b>AI Summary</b><p className="mt-2">{summary}</p></div>}</section>
  <section className="card"><h2 className="font-black text-xl"><ClipboardList className="inline"/> Assignments</h2>{data.assignments.map(a=><Assignment key={a.id} a={a} answer={answer[a.id]||""} setAnswer={v=>setAnswer({...answer,[a.id]:v})}/>) }{!data.assignments.length&&<p className="text-slate-500 mt-3">No assignments yet.</p>}</section></div>
  <AiTutorModal open={open} onClose={()=>setOpen(false)} materialId={materialId}/>
 </main>
}
function Assignment({a,answer,setAnswer}){const[msg,setMsg]=useState("");async function submit(){try{await api.post(`/assignments/${a.id}/submit`,{answer});setMsg("Submitted successfully")}catch(e){setMsg(e.response?.data?.message||"Submit failed")}}return <div className="bg-slate-50 p-4 rounded-xl mt-3"><b>{a.title}</b><p className="text-sm text-slate-500 mt-1">{a.description}</p><small>Due: {a.due_date||"Not set"} · Max marks: {a.max_marks}</small><textarea className="w-full border rounded-xl p-3 mt-3" placeholder="Write your answer..." value={answer} onChange={e=>setAnswer(e.target.value)}/><button className="btn bg-slate-900 text-white mt-2" onClick={submit}>Submit</button>{msg&&<p className="text-emerald-600 text-sm mt-2">{msg}</p>}</div>}
