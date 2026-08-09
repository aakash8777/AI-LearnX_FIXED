import React,{useState}from"react";
import{Link,useNavigate}from"react-router-dom";
import{useAuth}from"../context/AuthContext";
export default function Login(){const{login}=useAuth(),nav=useNavigate(),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState("");
 async function submit(e){e.preventDefault();setError("");try{await login(email,password);nav("/dashboard")}catch(x){setError(x.response?.data?.message||"Login failed")}}
 return <div className="min-h-screen grid md:grid-cols-2"><div className="hidden md:flex dark-panel text-white p-16 items-center"><div><h1 className="text-6xl font-black">Welcome back.</h1><p className="mt-4 text-slate-300">Your intelligent learning workspace.</p></div></div>
 <form onSubmit={submit} className="max-w-md w-full m-auto p-6"><h2 className="text-3xl font-black">Sign in</h2>{error&&<p className="mt-4 bg-red-50 text-red-600 p-3 rounded-xl">{error}</p>}
 <input className="w-full border rounded-xl p-3 mt-7" placeholder="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/>
 <input className="w-full border rounded-xl p-3 mt-3" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required/>
 <button className="btn bg-slate-900 text-white w-full mt-5">Login</button><p className="text-center text-sm mt-5">New user? <Link className="text-violet-600 font-bold" to="/register">Register</Link></p></form></div>}
