import { beforeEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
const mocks=vi.hoisted(()=>({get:vi.fn(),verify:vi.fn(),issue:vi.fn()}));
vi.mock('server-only',()=>({}));
vi.mock('next/navigation',()=>({notFound:()=>{throw new Error('NOT_FOUND');}}));
vi.mock('@/infrastructure/library/redirect-repository',()=>({redirectRepository:{get:mocks.get}}));
vi.mock('@/infrastructure/pdf/grants',()=>({verifyPDFGrant:mocks.verify,issuePDFGrant:mocks.issue}));
import PDFPage from './page';
import { defaultPDFPage } from '@/domain/pdf-page';
import { defaultQRProperties } from '@/domain/qr-properties';
const pdf={...defaultPDFPage('https://example.com/catalog.pdf'),title:'<script>unsafe</script>',description:'A & B'};
const qr={id:'saved',ownerId:'alice',version:3,config:{pdf,properties:defaultQRProperties()}};
const render=(grant='valid')=>PDFPage({params:Promise.resolve({id:'catalog'}),searchParams:Promise.resolve({grant,lang:'th'})});
beforeEach(()=>{vi.clearAllMocks();mocks.get.mockResolvedValue(qr);mocks.verify.mockResolvedValue(true);mocks.issue.mockResolvedValue('file-token');});
it('renders the shared template with escaped text only after a version-bound page grant',async()=>{
 const markup=renderToStaticMarkup(await render());
 expect(markup).toContain('data-template="folio"');expect(markup).toContain('data-theme="forest"');
 expect(markup).toContain('&lt;script&gt;unsafe&lt;/script&gt;');expect(markup).not.toContain('<script>');
 expect(markup).toContain('href="https://example.com/catalog.pdf"');
 expect(mocks.verify).toHaveBeenCalledWith('valid',{publicId:'catalog',version:3,fileId:'page'});
});
it('rejects missing, invalid and inactive access and grants uploaded downloads separately',async()=>{
 await expect(render('')).rejects.toThrow('NOT_FOUND');expect(mocks.get).not.toHaveBeenCalled();
 mocks.verify.mockResolvedValue(false);await expect(render()).rejects.toThrow('NOT_FOUND');
 mocks.verify.mockResolvedValue(true);mocks.get.mockResolvedValue({...qr,config:{...qr.config,properties:{...qr.config.properties,validity:{enabled:true,startsAt:'2099-01-01T00:00',endsAt:''}}}});
 await expect(render()).rejects.toThrow('NOT_FOUND');
 const fileId='11111111-1111-4111-8111-111111111111';
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,source:{type:'upload',fileId,name:'file.pdf',size:100}}}});
 const markup=renderToStaticMarkup(await render());
 expect(markup).toContain('/r/catalog?download=1&amp;grant=file-token');
 expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId});
});
it('renders persisted appearance on the public page through the shared presentation',async()=>{
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,appearance:{primary:'#112233',accent:'#ddeeff',headingFont:'georgia',bodyFont:'noto',headingColor:'#345678',bodyColor:'#567890',navigationColor:'#ffffff'}}}});
 const markup=renderToStaticMarkup(await render());
 for(const text of ['--pdf-primary:#112233','--pdf-accent:#ddeeff','--pdf-heading-font:Georgia','--pdf-body-font:','--pdf-heading-color:#345678','--pdf-body-color:#567890','--pdf-navigation:#ffffff','--pdf-on-navigation:#18252b','data-custom-navigation="true"'])expect(markup).toContain(text);
});

it('includes a welcome screen only when configured and grants its image separately',async()=>{
 const image={id:'11111111-1111-4111-8111-111111111111',name:'welcome.png',size:3};
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,welcome:{enabled:true,seconds:2.5,image}}}});
 const markup=renderToStaticMarkup(await render());expect(markup).toContain('class="welcome-screen"');expect(markup).toContain('welcome=1&amp;grant=file-token');
 expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId:`welcome:${image.id}`});
});
it('renders a saved cover using a public cover grant and leaves welcome independent',async()=>{
 const cover={id:'11111111-1111-4111-8111-111111111111',name:'cover.png',size:100};
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,cover}}});
 const markup=renderToStaticMarkup(await render());
 expect(markup).toContain('pdf-cover-art');expect(markup).toContain('/r/catalog?cover=1&amp;grant=file-token');
 expect(markup).not.toContain('class="pdf-art-sheet"');expect(markup).not.toContain('class="welcome-screen"');
 expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId:`cover:${cover.id}`});
});

it.each(['sarabun','prompt','kanit','anuphan'])('renders the saved %s font for public headings and text',async font=>{
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,appearance:{headingFont:font,bodyFont:font}}}});
 const markup=renderToStaticMarkup(await render());
 const family=font==='anuphan'?'Anuphan Variable':font[0].toUpperCase()+font.slice(1);
 expect(markup).toContain(`--pdf-heading-font:&quot;${family}&quot;`);
 expect(markup).toContain(`--pdf-body-font:&quot;${family}&quot;`);
});

it('passes the saved welcome fade to the shared public screen and keeps the PDF inert until dismissed',async()=>{
 const image={id:'11111111-1111-4111-8111-111111111111',name:'welcome.png',size:3};
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...pdf,welcome:{enabled:true,seconds:2.5,image,effect:'fade'}}}});
 const markup=renderToStaticMarkup(await render());
 expect(markup).toContain('data-effect="fade"');expect(markup).toContain('data-covered="true" inert="" aria-hidden="true"');
 expect(markup).toContain('<noscript>');expect(markup).toContain('.welcome-screen,.welcome-content{display:none}');
 expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId:`welcome:${image.id}`});
});

it('renders a collection list, strips hidden documents and issues separate per-document download/cover grants',async()=>{
 const {source,...base}=pdf,one='11111111-1111-4111-8111-111111111111',two='22222222-2222-4222-8222-222222222222',asset='33333333-3333-4333-8333-333333333333';
 const documents=[{id:one,enabled:true,title:'Visible document',description:'',button:'',source:{type:'upload',fileId:asset,name:'one.pdf',size:20},cover:{id:asset,name:'cover.webp',size:10}},{id:two,enabled:false,title:'Private hidden title',description:'',button:'',source:{type:'url',url:'https://example.com/hidden.pdf'}}];
 mocks.get.mockResolvedValue({...qr,config:{...qr.config,pdf:{...base,schemaVersion:2,startView:'list',documents}}});
 const markup=renderToStaticMarkup(await PDFPage({params:Promise.resolve({id:'catalog'}),searchParams:Promise.resolve({grant:'valid',doc:'list'})}));
 expect(markup).toContain('Visible document');expect(markup).not.toContain('Private hidden title');expect(markup).not.toContain('https://example.com/hidden.pdf');
 expect(markup).toContain(`doc=${one}`);expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId:`document:${one}:file:${asset}`});expect(mocks.issue).toHaveBeenCalledWith({publicId:'catalog',version:3,fileId:`document:${one}:cover:${asset}`});
});
