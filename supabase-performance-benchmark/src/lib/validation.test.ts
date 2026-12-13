import { describe,expect,it } from 'vitest';
import { benchmarkInput,todoInput } from './validation';
describe('input constraints',()=>{
 it('rejects privileged benchmark IDs in user records',()=>{expect(todoInput.safeParse({title:'A',benchmark_run_id:crypto.randomUUID()}).success).toBe(false)});
 it('requires a tagged UUID for cleanup',()=>{expect(benchmarkInput.safeParse({action:'cleanup',runId:'all'}).success).toBe(false)});
 it('rejects oversized seed batches',()=>{expect(benchmarkInput.safeParse({action:'seed',runId:crypto.randomUUID(),count:1001}).success).toBe(false)});
});
