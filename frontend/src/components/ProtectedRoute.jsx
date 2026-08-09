import React from"react";
import{Navigate}from"react-router-dom";
import{useAuth}from"../context/AuthContext";
export default function ProtectedRoute({children}){
 const{user,loading}=useAuth();
 if(loading)return <div className="min-h-screen grid place-items-center">Loading AI-LearnX...</div>;
 return user?children:<Navigate to="/login" replace/>;
}
