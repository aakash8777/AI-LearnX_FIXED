import React,{createContext,useContext,useEffect,useState}from"react";
import api from"../api/axios";
const AuthContext=createContext(null);

export function AuthProvider({children}){
 const[user,setUser]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{
  const token=localStorage.getItem("learnx_token");
  if(!token){setLoading(false);return}
  api.get("/auth/me").then(r=>setUser(r.data)).catch(()=>{
    localStorage.removeItem("learnx_token");localStorage.removeItem("user");setUser(null);
  }).finally(()=>setLoading(false));
 },[]);
 const save=(data)=>{
   localStorage.setItem("learnx_token",data.token);
   localStorage.setItem("user",JSON.stringify(data.user));
   setUser(data.user);
 };
 const register=async(form)=>save((await api.post("/auth/register",form)).data);
 const login=async(email,password)=>save((await api.post("/auth/login",{email,password})).data);
 const logout=()=>{localStorage.removeItem("learnx_token");localStorage.removeItem("user");setUser(null)};
 return <AuthContext.Provider value={{user,loading,register,login,logout}}>{children}</AuthContext.Provider>
}
export function useAuth(){return useContext(AuthContext)}
