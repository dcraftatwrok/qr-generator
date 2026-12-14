import {AccountScreen} from "../../src/components/account-screen";
import {oauthCallbackError} from "../../src/infrastructure/auth/errors";
import {createRoot} from 'react-dom/client';
import {useEffect,useState} from 'react';
import {QRLibraryScreen} from '../../src/components/qr-library-screen';
import {QRStudio} from '../../src/components/qr-studio';
import '@fontsource-variable/noto-sans';
import '@fontsource-variable/noto-sans-thai';
import '@fontsource-variable/noto-sans-sc';
import '../../src/app/globals.css';
import '../../src/components/pdf/pdf-fonts.css';
import '../../src/components/pdf/pdf-page.css';
import '../../src/components/ui/select.css';
import '../../src/components/member-studio.css';
import '../../src/components/qr-decoration-picker.css';
function App(){
 const [path,setPath]=useState(location.pathname+location.search),[record,setRecord]=useState<any>(null);
 useEffect(()=>{const sync=()=>setPath(location.pathname+location.search);window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[]);
 const id=path.match(/\/my-qr\/([^/]+)\/edit/)?.[1];
 useEffect(()=>{setRecord(null);if(id)fetch(`/api/library/${id}`).then(r=>r.json()).then(setRecord);},[id]);
 if(path.startsWith('/account')){const query=new URL(location.href).searchParams;return <AccountScreen key={path} email="owner@example.test" verified initialLocale="th" googleLinked={query.get('linked')==='unknown'?null:query.get('linked')==='1'} initialError={oauthCallbackError(query.get('error')??undefined)}/>;}
 return id?(record?<QRStudio key={record.id} signedIn initialRecord={record}/>:<p>Loading</p>):<QRLibraryScreen initialLocale="th" savedId={new URL(location.href).searchParams.get('saved')??undefined}/>;
}
createRoot(document.getElementById('root')!).render(<App/>);
