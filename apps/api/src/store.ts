import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import type { Project } from "@bucks/shared";
const root=path.resolve(process.env.STORAGE_DIR??"./storage");
const dataDir=path.join(root,"data"), file=path.join(dataDir,"projects.json");
export const storagePath=(...parts:string[])=>path.join(root,...parts);
export async function ensureStorage(){await Promise.all(["uploads","renders","data"].map(p=>mkdir(storagePath(p),{recursive:true})));}
export async function getProjects():Promise<Project[]>{try{return JSON.parse(await readFile(file,"utf8")) as Project[]}catch{return [];}}
export async function saveProjects(items:Project[]){await ensureStorage();const tmp=file+".tmp";await writeFile(tmp,JSON.stringify(items,null,2));await rename(tmp,file);}
export async function getProject(id:string){return (await getProjects()).find(p=>p.id===id);}
export async function putProject(p:Project){const all=await getProjects(),i=all.findIndex(x=>x.id===p.id);if(i<0)all.unshift(p);else all[i]=p;await saveProjects(all);}
export async function patchProject(id:string,patch:Partial<Project>){const p=await getProject(id);if(!p)return;const updated={...p,...patch};await putProject(updated);return updated;}
