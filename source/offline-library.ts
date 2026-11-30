export type LibraryAsset={id:string;kind:'audio'|'show';name:string;blob:Blob;savedAt:number;};
export type PlaylistItem={showId:string;audioId:string;title:string;};
export type ShowPlaylist={id:string;name:string;items:PlaylistItem[];updatedAt:number;};
export type PlaybackSchedule={id:string;playlistId:string;time:string;days:number[];enabled:boolean;};
const DB='cross-lights-library',VERSION=1;
function openDB():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const r=indexedDB.open(DB,VERSION);r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains('assets'))db.createObjectStore('assets',{keyPath:'id'});if(!db.objectStoreNames.contains('playlists'))db.createObjectStore('playlists',{keyPath:'id'});if(!db.objectStoreNames.contains('schedules'))db.createObjectStore('schedules',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function request<T>(store:string,mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await openDB();try{return await new Promise<T>((resolve,reject)=>{const tx=db.transaction(store,mode),r=run(tx.objectStore(store));r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
export async function saveLibraryAsset(asset:Omit<LibraryAsset,'savedAt'>){await request('assets','readwrite',s=>s.put({...asset,savedAt:Date.now()}));}
export async function getLibraryAsset(id:string){return request<LibraryAsset|undefined>('assets','readonly',s=>s.get(id));}
export async function listLibraryAssets(){return request<LibraryAsset[]>('assets','readonly',s=>s.getAll());}
export async function savePlaylist(playlist:ShowPlaylist){await request('playlists','readwrite',s=>s.put({...playlist,updatedAt:Date.now()}));}
export async function listPlaylists(){return request<ShowPlaylist[]>('playlists','readonly',s=>s.getAll());}
export async function deletePlaylist(id:string){await request('playlists','readwrite',s=>s.delete(id));}
export async function savePlaybackSchedule(schedule:PlaybackSchedule){await request('schedules','readwrite',s=>s.put(schedule));}
export async function listPlaybackSchedules(){return request<PlaybackSchedule[]>('schedules','readonly',s=>s.getAll());}
