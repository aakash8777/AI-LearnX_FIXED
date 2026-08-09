import React,{useState}from"react";
import{Link,useNavigate}from"react-router-dom";
import{useAuth}from"../context/AuthContext";
export default function Register(){const{register}=useAuth(),nav=useNavigate(),[form,setForm]=useState({name:"",email:"",password:"",role:"student"}),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const change=e=>setForm({...form,[e.target.name]:e.target.value});
 async function submit(e){e.preventDefault();setError("");setBusy(true);try{await register(form);nav("/dashboard")}catch(x){setError(x.response?.data?.message||"Registration failed")}finally{setBusy(false)}}
 return <div className="min-h-screen bg-slate-50 grid place-items-center p-6"><form onSubmit={submit} className="card w-full max-w-lg"><h2 className="text-3xl font-black">Create account</h2>{error&&<p className="mt-3 text-red-600 bg-red-50 p-3 rounded-xl">{error}</p>}
 <input name="name" className="w-full border rounded-xl p-3 mt-6" placeholder="Full name" onChange={change} required/>
 <input name="email" type="email" className="w-full border rounded-xl p-3 mt-3" placeholder="Email" onChange={change} required/>
 <input name="password" type="password" minLength="6" className="w-full border rounded-xl p-3 mt-3" placeholder="Password (6+ characters)" onChange={change} required/>
 <div className="grid grid-cols-2 gap-3 mt-4">{["student","faculty"].map(role=><button type="button" key={role} onClick={()=>setForm({...form,role})} className={`p-4 rounded-xl border text-left ${form.role===role?"bg-violet-50 border-violet-500":""}`}><b>{role==="student"?"Student":"Faculty"}</b><p className="text-xs text-slate-500">{role==="student"?"Learn":"Teach"}</p></button>)}</div>
 <button disabled={busy} className="btn bg-slate-900 text-white w-full mt-5">{busy?"Creating...":"Create Account"}</button><p className="text-center mt-4 text-sm">Already registered? <Link className="text-violet-600 font-bold" to="/login">Login</Link></p></form></div>}
