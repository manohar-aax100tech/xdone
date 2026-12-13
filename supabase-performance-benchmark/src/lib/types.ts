export type Todo = { id:string; title:string; description:string|null; is_completed:boolean; priority:'low'|'medium'|'high'; benchmark_run_id:string|null; created_at:string; updated_at:string };
export type Timing = { supabaseMs:number; backendMs:number; handlerMs:number; postgresMs:null };
export type Envelope<T> = { data:T|null; error:{code:string;message:string}|null; timing:Timing };
