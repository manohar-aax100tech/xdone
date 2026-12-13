export type AccessProblem={status:401|403|503;code:string;message:string;challenge?:boolean};
const loopback=new Set(['localhost','127.0.0.1','::1']);
function sameText(a:string,b:string){const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let difference=x.length^y.length;for(let i=0;i<Math.max(x.length,y.length);i++)difference|=(x[i]||0)^(y[i]||0);return difference===0}
export function accessProblem(hostname:string,host:string,headers:Headers,vercel:boolean,config:{enabled?:string;user?:string;password?:string}):AccessProblem|null{
 const enabled=config.enabled==='true';
 if(!enabled && (vercel||!loopback.has(hostname)))return {status:403,code:'LOCAL_ONLY',message:'Local access only'};
 const origin=headers.get('origin');
 if(origin){try{if(new URL(origin).host!==host)return {status:403,code:'ORIGIN',message:'Cross-origin requests are disabled'}}catch{return {status:403,code:'ORIGIN',message:'Invalid Origin header'}}}
 if(!enabled)return null;
 if(!config.user||config.user.includes(':')||!config.password||config.password.length<32)return {status:503,code:'AUTH_UNCONFIGURED',message:'Configure a user and a password of at least 32 characters for public access'};
 const header=headers.get('authorization')||'';
 if(!header.startsWith('Basic '))return {status:401,code:'AUTH_REQUIRED',message:'Sign in to access this benchmark',challenge:true};
 let supplied='';try{supplied=atob(header.slice(6))}catch{return {status:401,code:'AUTH_REQUIRED',message:'Invalid credentials',challenge:true}}
 if(!sameText(supplied,`${config.user}:${config.password}`))return {status:401,code:'AUTH_REQUIRED',message:'Invalid credentials',challenge:true};
 return null;
}
