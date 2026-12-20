import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { nanoid } from "nanoid";
import path from "node:path";
import archiver from "archiver";
import { rateLimit } from "express-rate-limit";
import { variationRequestSchema, editRecipeSchema, type Project } from "@bucks/shared";
import { ensureStorage,getProjects,getProject,putProject,patchProject,storagePath } from "./store.js";
import { generateRecipes } from "./recipes.js";
import { renderVideo } from "./render.js";
await ensureStorage();
const app=express();
const allowedOrigins=(process.env.WEB_ORIGIN??"http://localhost:5173").split(",").map(origin=>origin.trim()).filter(Boolean);
app.use(cors({origin:(origin,callback)=>callback(null,!origin||allowedOrigins.includes(origin))}));app.use(express.json({limit:"1mb"}));app.use(rateLimit({windowMs:60000,limit:120}));
const max=Number(process.env.MAX_UPLOAD_MB??500)*1024*1024;
const upload=multer({storage:multer.diskStorage({destination:async(_req,_file,cb)=>{await ensureStorage();cb(null,storagePath("uploads"));},filename:(_req,file,cb)=>cb(null,nanoid(12)+path.extname(file.originalname).toLowerCase())}),limits:{fileSize:max},fileFilter:(_req,file,cb)=>{const ok=["video/mp4","video/quicktime","video/webm"].includes(file.mimetype);cb(ok?null:new Error("Upload MP4, MOV or WebM."),ok);}});
app.get("/health",(_req,res)=>res.json({ok:true}));
app.get("/api/projects",async(_req,res)=>res.json({projects:await getProjects()}));
app.get("/api/projects/:id",async(req,res)=>{const p=await getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found"});res.json({project:p});});
app.post("/api/upload",upload.single("video"),async(req,res)=>{if(!req.file)return res.status(400).json({error:"Choose a video first."});const p:Project={id:nanoid(12),originalName:req.file.originalname,sourcePath:req.file.path,createdAt:new Date().toISOString(),status:"uploaded",variations:[]};await putProject(p);res.status(201).json({project:p});});
app.post("/api/projects/:id/generate",async(req,res)=>{const p=await getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found"});const parsed=variationRequestSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:parsed.error.flatten()});try{await patchProject(p.id,{status:"planning"});const suppliedRecipes=Array.isArray(req.body.recipes)?req.body.recipes:undefined;
const recipes=suppliedRecipes
 ? suppliedRecipes.map((item:unknown)=>{
   if(!item||typeof item!=="object"||Array.isArray(item))throw new Error("Each edit recipe must be an object.");
   const recipe=item as Record<string,unknown>;
   return editRecipeSchema.parse({...recipe,id:typeof recipe.id==="string"?recipe.id:nanoid(10),format:parsed.data.format});
 })
 : await generateRecipes(parsed.data);
if(recipes.length!==parsed.data.count)throw new Error("Recipe count must match the requested variation count.");const queued={...p,status:"queued" as const,variations:recipes.map(r=>({...r,status:"queued" as const}))};await putProject(queued);void(async()=>{for(const recipe of recipes){const latest=await getProject(p.id);if(!latest)break;await putProject({...latest,status:"rendering",variations:latest.variations.map(v=>v.id===recipe.id?{...v,status:"rendering" as const}:v)});try{const outputPath=await renderVideo(p.sourcePath,p.id,recipe);const current=await getProject(p.id);if(!current)break;await putProject({...current,variations:current.variations.map(v=>v.id===recipe.id?{...v,status:"completed" as const,outputPath}:v)});}catch(error){const current=await getProject(p.id);if(!current)break;await putProject({...current,variations:current.variations.map(v=>v.id===recipe.id?{...v,status:"failed" as const,error:error instanceof Error?error.message:"Render failed"}:v)});}}const done=await getProject(p.id);if(done)await putProject({...done,status:done.variations.some(v=>v.status==="completed")?"completed":"failed"});})();res.status(202).json({project:queued});}catch(error){await patchProject(p.id,{status:"failed"});res.status(500).json({error:error instanceof Error?error.message:"Could not create edit plan"});}});
app.get("/api/projects/:id/variations/:variationId/download",async(req,res)=>{const p=await getProject(req.params.id),v=p?.variations.find(x=>x.id===req.params.variationId);if(!v?.outputPath)return res.status(404).json({error:"Rendered video is not ready."});res.download(v.outputPath,`${v.title.replace(/[^a-z0-9-_]/gi,"-")}.mp4`);});
app.get("/api/projects/:id/download-all",async(req,res)=>{const p=await getProject(req.params.id);if(!p)return res.status(404).json({error:"Project not found"});const ready=p.variations.filter(v=>v.outputPath);if(!ready.length)return res.status(404).json({error:"No completed videos yet."});res.attachment("bucks-reels-variations.zip");const zip=archiver("zip",{zlib:{level:5}});zip.on("error",e=>res.destroy(e));zip.pipe(res);for(const v of ready)zip.file(v.outputPath!,{name:v.title.replace(/[^a-z0-9-_]/gi,"-")+".mp4"});await zip.finalize();});
app.use((error:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>res.status(400).json({error:error instanceof Error?error.message:"Request failed"}));
app.listen(Number(process.env.PORT??process.env.API_PORT??4000),"0.0.0.0",()=>console.log("Bucks Reels API ready"));
