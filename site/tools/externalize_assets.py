#!/usr/bin/env python3
"""Make a light, same-origin Site from a complete HOPE portable HTML.

Image bytes, photo identities, geometry and calibration data remain unchanged.
The hosted copy can rehydrate its assets for a calibrated offline HTML export.
"""
from __future__ import annotations
import argparse,base64,hashlib,json,re
from pathlib import Path

URI=re.compile(r'data:(image/[A-Za-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)')
RELATIVE_PATTERN=r'assets/media/[0-9a-f]{64}\.(?:png|jpg|webp|gif|svg|avif|bin)'

HOSTED_HELPERS=r'''
// Hosted image sources retain exact source bytes and source-hash camera identities.
function hopeAssetSource(value,mime='image/jpeg'){
 if(typeof value!=='string')return '';
 return /^(?:data:|https?:|blob:|\/|assets\/)/.test(value)?value:'data:'+mime+';base64,'+value;
}
function hopePhotoSource(photo){return photo?hopeAssetSource(photo.src||photo.data||'','image/jpeg'):'';}
function hopeHostedAssets(){
 const node=document.getElementById('hopeHostedAssets');
 if(!node)return [];
 try{return JSON.parse(node.textContent).assets||[];}catch(error){return [];}
}
async function hopeBuildPortableHtml(progress){
 const assets=hopeHostedAssets(),copies=new Map();let next=0,complete=0;
 const convert=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not prepare an offline image.'));reader.readAsDataURL(blob);});
 async function worker(){
  while(next<assets.length){
   const asset=assets[next++],response=await fetch(new URL(asset.url,document.baseURI),{credentials:'same-origin'});
   if(!response.ok)throw Error('Could not load an image for the offline model ('+response.status+').');
   const bytes=await response.arrayBuffer();
   if(bytes.byteLength!==asset.bytes)throw Error('An offline image is incomplete. Please retry the download.');
   if(globalThis.crypto?.subtle){const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));const hash=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');if(hash!==asset.sha256)throw Error('An offline image does not match its source. Please reload the page.');}
   copies.set(asset.url,await convert(new Blob([bytes],{type:asset.mime})));
   complete++;if(progress)progress(complete,assets.length);
  }
 }
 await Promise.all(Array.from({length:Math.min(4,assets.length)},worker));
 let html=v15BuildCalibratedHtml();
 html=html.replace(/<script\b[^>]*id=["']hopeHostedAssets["'][^>]*>[\s\S]*?<\/script>/i,'');
 html=html.replace(/assets\/media\/[0-9a-f]{64}\.(?:png|jpg|webp|gif|svg|avif|bin)/g,url=>copies.get(url)||url);
 if(assets.length&&/assets\/media\/[0-9a-f]{64}\.(?:png|jpg|webp|gif|svg|avif|bin)/.test(html))throw Error('The offline model still references an image on this Site.');
 return html;
}
async function hopeExportPortableHtml(){
 const button=document.getElementById('v15ExportHtml');if(button?.disabled)return false;
 if(button)button.disabled=true;
 try{
  const notice=v15ExportNotice();v15Status('Preparing the complete offline model…');
  const html=await hopeBuildPortableHtml((count,total)=>v15Status('Preparing offline images '+count+' / '+total+'…'));
  v15Download(html,'__OFFLINE_NAME__','text/html');
  v15Status('Offline HTML downloaded with original images and saved photo views.'+notice);return true;
 }catch(error){v15Status('Offline download could not finish: '+error.message+' Your saved views are unchanged.');return false;}
 finally{if(button)button.disabled=false;}
}
window.hopePortableExport={build:hopeBuildPortableHtml,download:hopeExportPortableHtml,getState:()=>({assetCount:hopeHostedAssets().length,sourceBytesPreserved:true,standaloneExport:true})};
'''

def sniff(raw:bytes,declared:str='image/jpeg'):
 if raw.startswith(b'\x89PNG\r\n\x1a\n'):return 'image/png','png'
 if raw.startswith(b'\xff\xd8\xff'):return 'image/jpeg','jpg'
 if raw.startswith((b'GIF87a',b'GIF89a')):return 'image/gif','gif'
 if raw.startswith(b'RIFF') and raw[8:12]==b'WEBP':return 'image/webp','webp'
 if b'<svg' in raw[:2048]:return 'image/svg+xml','svg'
 if raw[4:8]==b'ftyp' and b'avif' in raw[:32]:return 'image/avif','avif'
 return declared,'bin'

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--input',required=True,type=Path);ap.add_argument('--dist',required=True,type=Path);ap.add_argument('--download-name');args=ap.parse_args()
 original=args.input.read_bytes();text=original.decode('utf-8');dist=args.dist.resolve();assetdir=dist/'assets/media';assetdir.mkdir(parents=True,exist_ok=True)
 if 'id="hopeHostedAssets"' in text:raise ValueError('Input is already hosted; use the complete portable HTML as input.')
 assets={};photos=[];rewrites=[]
 def save(raw,kind,reference,declared='image/jpeg'):
  digest=hashlib.sha256(raw).hexdigest();mime,ext=sniff(raw,declared);url=f'assets/media/{digest}.{ext}'
  path=dist/url
  if digest not in assets:
   path.write_bytes(raw);assets[digest]={'url':url,'sha256':digest,'bytes':len(raw),'mime':mime,'kinds':[],'references':[]}
  row=assets[digest]
  if row['mime']!=mime:raise ValueError('Conflicting image type for identical bytes')
  if kind not in row['kinds']:row['kinds'].append(kind)
  if reference not in row['references']:row['references'].append(reference)
  return row['url']
 def process_photo_rows(rows,where):
  for p in rows:
   if not isinstance(p,dict) or 'key' not in p or 'data' not in p:raise ValueError('Unexpected photo schema')
   if not p['data']:raise ValueError('Photo has no embedded payload: '+p['key'])
   if p['data'].startswith('data:'):
    m=URI.fullmatch(p['data']);assert m;pdata=base64.b64decode(m[2],validate=True);declared=m[1]
   else:pdata=base64.b64decode(p['data'],validate=True);declared='image/jpeg'
   url=save(pdata,'photo',p['key'],declared);photos.append({'key':p['key'],'sha256':hashlib.sha256(pdata).hexdigest(),'url':url,'bytes':len(pdata),'declaration':where});p['src']=url;p['data']=''
  return json.dumps(rows,ensure_ascii=False,separators=(',',':'))
 pattern=re.compile(r'(const REFERENCE_PHOTOS=)(.*?)(;\n)')
 match=pattern.search(text)
 if not match:raise ValueError('Initial REFERENCE_PHOTOS declaration was not found')
 rows=json.loads(match[2]);replacement=match[1]+process_photo_rows(rows,'initial')+match[3];text=text[:match.start()]+replacement+text[match.end():]
 pattern=re.compile(r'(REFERENCE_PHOTOS\.push\(\.\.\.)(.*?)(\);\n)')
 text,n=pattern.subn(lambda m:m[1]+process_photo_rows(json.loads(m[2]),'appended')+m[3],text);rewrites.append({'appendedPhotoDeclarations':n})
 # Two original CAD overview PNGs are raw base64 inside a small JS object.
 pattern=re.compile(r'const images=\{(.*?)\};\n')
 match=pattern.search(text)
 if match:
  pairs=re.findall(r"([A-Za-z_$][\w$]*):'([A-Za-z0-9+/=]+)'",match[1])
  if not pairs:raise ValueError('Could not decode images object')
  image_urls={key:save(base64.b64decode(data,validate=True),'cad-overview',key,'image/png')for key,data in pairs}
  replacement='const images='+json.dumps(image_urls,separators=(',',':'))+';\n';text=text[:match.start()]+replacement+text[match.end():];rewrites.append({'cadOverviewImages':len(pairs)})
 # Thumbnails, measurement screenshots and other existing image data URIs.
 def uri_replace(m):return save(base64.b64decode(m[2],validate=True),'inline-image',f'uri-{hashlib.sha256(m[0].encode()).hexdigest()[:16]}',m[1])
 text,count=URI.subn(uri_replace,text);rewrites.append({'inlineImageURIs':count})
 # Existing consumers used a hardcoded JPEG prefix even for one PNG original.
 changes=[
  ('src="data:image/png;base64,\'+images[tab]+\'"','src="\'+hopeAssetSource(images[tab],\'image/png\')+\'"'),
  ('src="data:image/jpeg;base64,\'+p.data+\'"','src="\'+hopePhotoSource(p)+\'"'),
  ("'data:image/jpeg;base64,'+REFERENCE_PHOTOS.find(p=>p.key===key).data","hopePhotoSource(REFERENCE_PHOTOS.find(p=>p.key===key))"),
  ("'data:image/jpeg;base64,'+photo.data","hopePhotoSource(photo)"),
  ("'data:image/jpeg;base64,'+p.data","hopePhotoSource(p)"),
  ("'data:image/jpeg;base64,'+record.data","hopePhotoSource(record)"),
 ]
 for old,new in changes:
  n=text.count(old);text=text.replace(old,new);rewrites.append({'consumer':old[:65],'count':n})
 if "'data:image/jpeg;base64,'+" in text or 'src="data:image/jpeg;base64,' in text:raise ValueError('A legacy hardcoded photo consumer remains')
 version=re.search(r'V\d+',args.input.stem);name=args.download_name or ('HOPE_NYO_3D_'+(version[0]+'_' if version else '')+'Calibrated_Offline.html')
 helpers=HOSTED_HELPERS.replace('__OFFLINE_NAME__',name)
 marker="const v15PristineHtml='<!doctype html>\\n'+document.documentElement.outerHTML;"
 if text.count(marker)!=1:raise ValueError('Pristine HTML snapshot hook is not unique')
 text=text.replace(marker,marker+'\n'+helpers)
 pattern=re.compile(r"v15Id\('v15ExportHtml'\)\.addEventListener\('click',\(\)=>\{[^\n]*?\}\);")
 text,n=pattern.subn("v15Id('v15ExportHtml').addEventListener('click',()=>hopeExportPortableHtml());",text)
 if n!=1:raise ValueError('Offline export listener hook is not unique')
 # The complete asset list is removed before rehydration, avoiding duplicate payloads.
 manifest={'format':'hope-nyo-hosted-assets','version':1,'sourceSha256':hashlib.sha256(original).hexdigest(),'assets':list(assets.values()),'photos':photos,'rewrites':rewrites}
 inline={'format':manifest['format'],'assets':[{k:r[k]for k in ['url','sha256','bytes','mime']}for r in assets.values()]}
 html_manifest='<script id="hopeHostedAssets" type="application/json">'+json.dumps(inline,separators=(',',':'))+'</script>'
 if text.count('</head>')!=1:raise ValueError('HTML head closing hook is not unique')
 text=text.replace('</head>',html_manifest+'\n</head>')
 # Helpful label for the inherited advanced export button.
 text=text.replace('id="v15ExportHtml"','id="v15ExportHtml" title="Download a complete offline HTML with original images and saved photo views"')
 output=dist/'index.html';output.write_text(text)
 if output.stat().st_size>=25*1024*1024:raise ValueError('Hosted index exceeds 25 MiB')
 for r in assets.values():
  if r['bytes']>=25*1024*1024:raise ValueError('Image exceeds 25 MiB')
  if hashlib.sha256((dist/r['url']).read_bytes()).hexdigest()!=r['sha256']:raise ValueError('Extracted image byte mismatch')
 if args.input.read_bytes()!=original:raise ValueError('Portable input was changed')
 summary={'input':str(args.input.resolve()),'sourceSha256':manifest['sourceSha256'],'dist':str(dist),'indexBytes':output.stat().st_size,'indexSha256':hashlib.sha256(output.read_bytes()).hexdigest(),'assetCount':len(assets),'assetBytes':sum(r['bytes']for r in assets.values()),'maximumAssetBytes':max(r['bytes']for r in assets.values()),'photoCount':len(photos),'portableExport':'asynchronous same-origin fetch, byte count and SHA-256 verification, complete data-URI rehydration; calibration JSON uses existing exporter','allAssetBytesVerified':True,'portableInputUnchanged':True}
 manifest['summary']=summary;(dist/'assets/manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 (dist/'assets/externalization-summary.json').write_text(json.dumps(summary,indent=2)+'\n')
 print(json.dumps(summary,indent=2))

if __name__=='__main__':main()
