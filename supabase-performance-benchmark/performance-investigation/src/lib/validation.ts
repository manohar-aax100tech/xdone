import { z } from 'zod';
export const uuid = z.uuid();
export const todoInput = z.object({title:z.string().trim().min(1).max(200),description:z.string().max(2000).nullable().optional(),is_completed:z.boolean().optional(),priority:z.enum(['low','medium','high']).default('medium')}).strict();
export const todoPatch = todoInput.partial().refine(x=>Object.keys(x).length>0,'No changes supplied');
export const listQuery = z.object({page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),status:z.enum(['all','open','completed']).default('all'),priority:z.enum(['all','low','medium','high']).default('all'),sort:z.enum(['asc','desc']).default('desc'),q:z.string().trim().max(100).optional()});
export const bulkInput = z.object({todos:z.array(todoInput).min(1).max(1000)}).strict();
export const benchmarkOperation = z.enum(['read_one','read_10','read_100','read_1000','filtered','sorted','search','count','insert_one','update_one','delete_one','bulk_10','bulk_100','bulk_1000']);
export const benchmarkInput = z.discriminatedUnion('action',[
 z.object({action:z.literal('seed'),runId:uuid,count:z.number().int().min(1).max(1000),confirmHeavy:z.boolean().optional()}).strict(),
 z.object({action:z.literal('cleanup'),runId:uuid}).strict(),
 z.object({action:z.literal('sample'),runId:uuid,operation:benchmarkOperation,fixtureId:uuid.optional()}).strict()
]);
export function parseQuery(url:string){const p=new URL(url).searchParams;return listQuery.parse(Object.fromEntries(p.entries()));}
