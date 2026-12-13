import { describe,expect,it } from 'vitest';
import { aggregate,summarize } from './metrics';
describe('benchmark statistics',()=>{
 it('interpolates percentiles and computes population deviation',()=>{const r=summarize([1,2,3,4,5]);expect(r).toMatchObject({min:1,max:5,avg:3,p50:3,p90:4.6,p95:4.8,p99:4.96});expect(r.stddev).toBe(1.41)});
 it('keeps slow failed requests in overall client latency',()=>{const s=[{index:0,ok:true,timeout:false,clientMs:10,supabaseMs:4,handlerMs:6,backendMs:2,bytes:50,status:200},{index:1,ok:false,timeout:true,clientMs:100,supabaseMs:0,handlerMs:0,backendMs:0,bytes:0,status:0}];const r=aggregate(s,1000);expect(r).toMatchObject({success:1,failed:1,timeouts:1,errorPct:50,rps:2,bytes:50,smallSample:true});expect(r.client.avg).toBe(55);expect(r.successfulClient.avg).toBe(10)});
});
