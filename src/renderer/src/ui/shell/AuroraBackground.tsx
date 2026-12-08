import { useEffect,useState } from 'react';
export function AuroraBackground({animated}:{animated:boolean}){
 const [visible,setVisible]=useState(true),[reduced,setReduced]=useState(false);
 useEffect(()=>{const motion=window.matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(motion.matches);const visibility=()=>setVisible(document.visibilityState==='visible');update();visibility();motion.addEventListener('change',update);document.addEventListener('visibilitychange',visibility);return()=>{motion.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);};},[]);
 return <div className="aurora-field" aria-hidden="true" data-animated={animated&&visible&&!reduced?'true':'false'}><span className="aurora-orb orb-violet"/><span className="aurora-orb orb-cyan"/><span className="aurora-orb orb-magenta"/><span className="aurora-orb orb-amber"/></div>;
}
