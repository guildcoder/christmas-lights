const dbName='christmas-glow-audio';
function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(dbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function saveAudio(file:File){const db=await openDB();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction('audio','readwrite');tx.objectStore('audio').put({name:file.name,type:file.type,blob:file},'current');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function loadAudio():Promise<File|null>{const db=await openDB();try{return await new Promise((resolve,reject)=>{const r=db.transaction('audio').objectStore('audio').get('current');r.onsuccess=()=>resolve(r.result?new File([r.result.blob],r.result.name,{type:r.result.type}):null);r.onerror=()=>reject(r.error);});}finally{db.close();}}

export async function savePlaylist<T>(tracks:T[]){
 const db=await openDB();
 try{
   await new Promise<void>((resolve,reject)=>{
     const tx=db.transaction('audio','readwrite');
     tx.objectStore('audio').put(tracks,'playlist');
     tx.objectStore('audio').delete('current');
     tx.oncomplete=()=>resolve();
     tx.onerror=tx.onabort=()=>reject(tx.error);
   });
 }finally{db.close();}
}
export async function loadPlaylist<T>():Promise<T[]|undefined>{
 const db=await openDB();
 try{
   return await new Promise((resolve,reject)=>{
     const request=db.transaction('audio').objectStore('audio').get('playlist');
     request.onsuccess=()=>resolve(request.result);
     request.onerror=()=>reject(request.error);
   });
 }finally{db.close();}
}
