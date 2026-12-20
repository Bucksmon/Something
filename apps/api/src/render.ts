import { spawn } from "node:child_process";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import type { EditRecipe } from "@bucks/shared";
import { storagePath } from "./store.js";
function esc(s:string){return s.replace(/\\/g,"\\\\").replace(/:/g,"\\:").replace(/'/g,"\\'").replace(/%/g,"\\%").replace(/,/g,"\\,").replace(/\[/g,"\\[").replace(/\]/g,"\\]");}
function run(bin:string,args:string[]){return new Promise<void>((resolve,reject)=>{const p=spawn(bin,args,{stdio:["ignore","ignore","pipe"]});let err="";p.stderr.on("data",x=>err+=x.toString());p.on("error",reject);p.on("close",c=>c===0?resolve():reject(new Error(err.slice(-2500)||`FFmpeg exited ${c}`)));});}
export async function renderVideo(source:string,projectId:string,r:EditRecipe){
 await access(source);const dir=storagePath("renders",projectId);await mkdir(dir,{recursive:true});const output=path.join(dir,r.id+".mp4");
 const [w,h]=r.format==="9:16"?[1080,1920]:r.format==="1:1"?[1080,1080]:[1920,1080];
 const y=r.textPosition==="top"?"h*0.10":r.textPosition==="middle"?"(h-text_h)/2":"h*0.82";
 const color=r.accent==="yellow"?"0xFFE45E":r.accent==="cyan"?"0x6DE5FF":"white";
 const text=esc(r.hook||r.title);
 const vf=[`scale=${w}:${h}:force_original_aspect_ratio=increase`,`crop=${w}:${h}:x=(iw-ow)/2:y=${r.crop==="top"?"0":r.crop==="bottom"?"ih-oh":"(ih-oh)/2"}`,`eq=brightness=${r.brightness}:saturation=${r.saturation}:contrast=${r.contrast}`,`drawtext=text='${text}':fontcolor=${color}:fontsize=${Math.round(w*.045)}:borderw=4:bordercolor=black@0.7:x=(w-text_w)/2:y=${y}:box=1:boxcolor=black@0.2:boxborderw=18`].join(",");
 const args=["-y","-i",source,"-vf",vf,"-filter:a",`atempo=${r.speed}`,"-map","0:v:0"];
 if(!r.mute)args.push("-map","0:a?");
 args.push("-c:v","libx264","-preset","veryfast","-crf","23","-c:a","aac","-b:a","160k","-movflags","+faststart","-shortest",output);
 await run(process.env.FFMPEG_PATH||"ffmpeg",args);return output;
}
