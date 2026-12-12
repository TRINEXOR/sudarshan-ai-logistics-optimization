import React from 'react'
import { motion } from 'framer-motion'

interface KPICardProps { icon:string; label:string; value:string|number; trend:string; trendUp:boolean; color:string; bgColor:string; index?:number }

export const KPICard: React.FC<KPICardProps> = ({icon,label,value,trend,trendUp,color,bgColor,index=0}) => (
  <motion.div
    initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:index*.07,duration:.4,ease:[.34,1.56,.64,1]}}
    style={{background:'var(--card2)',border:'1px solid var(--border)',borderRadius:10,padding:'13px 15px',position:'relative',overflow:'hidden',cursor:'default',transition:'border-color .2s,box-shadow .2s'}}
    whileHover={{borderColor:color,boxShadow:`0 0 20px ${color}20`}}>
    <div style={{width:34,height:34,borderRadius:8,background:bgColor,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17,marginBottom:9}}>{icon}</div>
    <div style={{fontSize:22,fontWeight:800,lineHeight:1,color}}>{value}</div>
    <div style={{fontSize:11,color:'var(--text2)',marginTop:4,fontWeight:500}}>{label}</div>
    <div style={{fontSize:10,marginTop:5,fontWeight:600,color:trendUp?'var(--green)':'var(--red)'}}>{trend}</div>
    <div style={{position:'absolute',bottom:-4,right:3,fontSize:40,opacity:.06,userSelect:'none'}}>{icon}</div>
  </motion.div>
)

export const KPIGrid: React.FC<{kpis:KPICardProps[]}> = ({kpis}) => (
  <div style={{display:'grid',gridTemplateColumns:`repeat(${Math.min(kpis.length,4)},1fr)`,gap:12,marginBottom:16}}>
    {kpis.map((k,i)=><KPICard key={k.label} {...k} index={i}/>)}
  </div>
)

export const DASHBOARD_KPIS: KPICardProps[] = [
  {icon:'📦',label:'Total Deliveries',    value:'18,247',trend:'↑ 9.3% vs last week',trendUp:true, color:'#3b82f6',bgColor:'rgba(59,130,246,.15)'},
  {icon:'🚛',label:'Active Vehicles',     value:'312',   trend:'↑ 18 added',          trendUp:true, color:'#10b981',bgColor:'rgba(16,185,129,.15)'},
  {icon:'⚠', label:'Delayed Shipments',  value:'24',    trend:'↓ 28% improvement',   trendUp:false,color:'#f59e0b',bgColor:'rgba(245,158,11,.15)'},
  {icon:'❤', label:'Fleet Health Score', value:'91.4%', trend:'↑ 2.3% improvement',  trendUp:true, color:'#10b981',bgColor:'rgba(16,185,129,.15)'},
]
