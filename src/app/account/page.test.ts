import { beforeEach, expect, it, vi } from 'vitest';
const mocks=vi.hoisted(()=>({session:vi.fn(),accounts:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({redirect:(path:string)=>{throw new Error(`redirect:${path}`);}}));
vi.mock('@/infrastructure/auth/server',()=>({getCurrentSession:mocks.session,auth:{getSession:mocks.session,listAccounts:mocks.accounts}}));
vi.mock('@/components/account-screen',()=>({AccountScreen:()=>null}));
import Account from './page';
beforeEach(()=>{vi.resetAllMocks();mocks.session.mockResolvedValue({data:{user:{email:'owner@example.test',emailVerified:true}}});});
it('requires the server session before reading connected accounts',async()=>{
 mocks.session.mockResolvedValue({data:null});await expect(Account({searchParams:Promise.resolve({})})).rejects.toThrow('redirect:/login');expect(mocks.accounts).not.toHaveBeenCalled();
});
it('passes only connection status and a mapped error to presentation, never provider tokens',async()=>{
 mocks.accounts.mockResolvedValue({data:[{providerId:'google',accessToken:'must-not-leak'}],error:null});
 const view=await Account({searchParams:Promise.resolve({lang:'th',error:'email_does_not_match'})});
 expect(view.props.googleLinked).toBe(true);expect(view.props.initialError).toBe('linkFailed');expect(JSON.stringify(view.props)).not.toContain('must-not-leak');
 mocks.accounts.mockResolvedValue({data:[{providerId:'credential'}],error:null});expect((await Account({searchParams:Promise.resolve({})})).props.googleLinked).toBe(false);
 mocks.accounts.mockRejectedValue(new Error('provider unreachable'));expect((await Account({searchParams:Promise.resolve({})})).props.googleLinked).toBeNull();
});
