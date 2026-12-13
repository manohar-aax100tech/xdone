import { describe,expect,it } from 'vitest';
import { accessProblem } from './access';
const user='admin',password='a'.repeat(64),config={enabled:'true',user,password};
describe('deployment access',()=>{
 it('blocks Vercel by default',()=>{expect(accessProblem('example.vercel.app','example.vercel.app',new Headers(),true,{enabled:'false'})?.code).toBe('LOCAL_ONLY')});
 it('requires configured credentials before enabling public access',()=>{expect(accessProblem('example.vercel.app','example.vercel.app',new Headers(),true,{enabled:'true'})?.code).toBe('AUTH_UNCONFIGURED')});
 it('challenges unauthenticated requests',()=>{expect(accessProblem('example.vercel.app','example.vercel.app',new Headers(),true,config)).toMatchObject({status:401,challenge:true})});
 it('accepts the configured admin credentials',()=>{const headers=new Headers({authorization:`Basic ${btoa(`${user}:${password}`)}`});expect(accessProblem('example.vercel.app','example.vercel.app',headers,true,config)).toBeNull()});
 it('rejects cross-origin calls even with credentials',()=>{const headers=new Headers({origin:'https://other.example',authorization:`Basic ${btoa(`${user}:${password}`)}`});expect(accessProblem('example.vercel.app','example.vercel.app',headers,true,config)?.code).toBe('ORIGIN')});
});
