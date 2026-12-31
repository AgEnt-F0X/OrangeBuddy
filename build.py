"""Build unpacked and root-manifest ZIP packages from the Chromium release."""
from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parent
out=root/'dist'
out.mkdir(exist_ok=True)
src=root/'extension'
files={p.name:p.read_bytes() for p in src.iterdir() if p.is_file()}
assert len(files)==20 and 'theme.css' in files and 'darkreader.js' not in files
def replace(name,a,b):
    assert a.encode() in bundle[name], (name,a)
    bundle[name]=bundle[name].replace(a.encode(),b.encode())
for target in ['Chromium','Firefox','Safari']:
    bundle=dict(files)
    m=json.loads(bundle['manifest.json'])
    if target!='Chromium':
        m['background']={'scripts':['stats.js','notebook.js','worker.js'],'persistent':False}
        if target=='Firefox':
            m['browser_specific_settings']={'gecko':{'id':'afterboards-dark@afterboards-local.invalid','strict_min_version':'140.0','data_collection_permissions':{'required':['none']}},'gecko_android':{'strict_min_version':'142.0'}}
        bundle['manifest.json']=(json.dumps(m,indent=2)+'\n').encode()
        # Promise APIs are exposed under browser in Gecko and WebKit.
        replace('capture.js',"chrome.runtime.sendMessage({type:'ab-notes',op,...data},response=>resolve(response||{error:chrome.runtime.lastError?.message||'Save failed'}));","chrome.runtime.sendMessage({type:'ab-notes',op,...data}).then(response=>resolve(response||{error:'Save failed'}),e=>resolve({error:e?.message||'Save failed'}));")
        replace('tracker.js',"new Promise(resolve=>chrome.runtime.sendMessage({type:'ab-sample',sample},ok=>resolve(!chrome.runtime.lastError && ok)))","chrome.runtime.sendMessage({type:'ab-sample',sample}).then(Boolean,()=>false)")
        replace('worker.js',"if(typeof importScripts==='function')importScripts('stats.js','notebook.js');","")
        for file in ['capture.js','tracker.js','theme.js','worker.js','player.js','review.js']:
            for prefix in ['chrome.storage.local','local','store']:
                hook=prefix+'.onChanged.addListener('
                if hook.encode() in bundle[file]:
                    replace(file,hook,"listenLocal(")
                    bundle[file]=b"const listenLocal=fn=>chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local')fn(changes)});\n"+bundle[file]
            replace(file,'chrome.','browser.')
            if file=='review.js':
                replace(file,"'use strict';","")
                bundle[file]=b"'use strict';\n"+bundle[file]
            bundle[file]=b"(()=>{\n"+bundle[file]+b"\n})();\n"
    folder=out/('OrangeBuddy-V1-'+target)
    if target!='Chromium':
        folder.mkdir(exist_ok=True)
        assert not {p.name for p in folder.iterdir()}-set(bundle)
        for name,data in bundle.items():(folder/name).write_bytes(data)
    path=folder.with_suffix('.zip')
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for name,data in bundle.items():z.writestr(name,data)
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None and len(z.namelist())==len(bundle)
        assert all(z.read(name)==data for name,data in bundle.items())
        assert m['permissions']==['storage']
        print(path.name,m['version'],len(bundle))


def package(name, entries):
    path=out/name
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for key,data in entries.items():z.writestr(key,data)
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None and set(z.namelist())==set(entries)
        assert all(z.read(k)==v for k,v in entries.items())
        print(name,len(entries),'verified')

source={'extension/'+k:v for k,v in files.items()}
for name in ['build.py','README.md','icon.svg']:
    source[name]=(root/name).read_bytes()
package('OrangeBuddy-V1-Review-Source.zip',source)
