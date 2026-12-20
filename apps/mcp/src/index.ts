import "dotenv/config";
import { createServer } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const apiValue=(process.env.API_BASE_URL??"http://localhost:4000").replace(/\/$/,"");
const api=apiValue.startsWith("http")?apiValue:`https://${apiValue}`;
const token=process.env.MCP_BEARER_TOKEN;

async function apiRequest(path:string,init?:RequestInit){
 const r=await fetch(api+path,init);
 const data=await r.json().catch(()=>({})) as Record<string,unknown>;
 if(!r.ok)throw new Error(String(data.error??`API returned ${r.status}`));
 return data;
}
const recipeSchema=z.object({
 title:z.string().min(1).max(80),hook:z.string().max(120).optional(),
 format:z.enum(["9:16","16:9","1:1"]),crop:z.enum(["center","top","bottom"]),
 speed:z.number().min(.75).max(1.25),brightness:z.number().min(-.2).max(.2),
 saturation:z.number().min(.5).max(1.5),contrast:z.number().min(.8).max(1.2),
 textPosition:z.enum(["top","middle","bottom"]),accent:z.enum(["white","yellow","cyan"]),
 mute:z.boolean().default(false)
});
function createMcpServer(){
 const mcp=new McpServer({name:"bucks-reels-studio",version:"0.2.0"});
 mcp.tool("list_projects","List uploaded source videos and editing projects.",{},async()=>({content:[{type:"text",text:JSON.stringify(await apiRequest("/api/projects"),null,2)}]}));
 mcp.tool("get_project","Read render progress and variation status for a project.",{projectId:z.string()},async({projectId})=>({content:[{type:"text",text:JSON.stringify(await apiRequest("/api/projects/"+encodeURIComponent(projectId)),null,2)}]}));
 mcp.tool("generate_variations","Generate 5–20 variations using the app's built-in recipe generator. For GPT-authored editing instructions use render_edit_plan.",{
  projectId:z.string(),count:z.number().int().min(5).max(20).default(10),
  format:z.enum(["9:16","16:9","1:1"]).default("9:16"),
  style:z.enum(["mixed","visual","captions","creative"]).default("mixed"),
  captionText:z.string().max(500).optional()
 },async({projectId,count,format,style,captionText})=>({content:[{type:"text",text:JSON.stringify(await apiRequest("/api/projects/"+encodeURIComponent(projectId)+"/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({count,format,style,captionText})}),null,2)}]}));
 mcp.tool("render_edit_plan","Render a GPT-authored set of 5–20 precise editing recipes. Use this when ChatGPT should decide the hooks, visual treatment, crop, pacing and caption overlay; FFmpeg applies the plan to the original video.",{
  projectId:z.string(),variations:z.array(recipeSchema).min(5).max(20)
 },async({projectId,variations})=>{
  const format=variations[0]?.format??"9:16";
  if(variations.some(v=>v.format!==format))throw new Error("All variations in one batch must use the same output format.");
  const data=await apiRequest("/api/projects/"+encodeURIComponent(projectId)+"/generate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({count:variations.length,format,style:"creative",recipes:variations})});
  return{content:[{type:"text",text:JSON.stringify(data,null,2)}]};
 });
 mcp.tool("get_download_links","Get direct download links for completed edits and a ZIP archive.",{projectId:z.string()},async({projectId})=>{
  const data=await apiRequest("/api/projects/"+encodeURIComponent(projectId)) as {project:{variations:Array<{id:string;title:string;status:string}>}};
  const links=data.project.variations.filter(v=>v.status==="completed").map(v=>({title:v.title,url:`${api}/api/projects/${projectId}/variations/${v.id}/download`}));
  return{content:[{type:"text",text:JSON.stringify({downloads:links,zip:`${api}/api/projects/${projectId}/download-all`},null,2)}]};
 });
 return mcp;
}
const http=createServer(async(req,res)=>{
 if(req.url==="/health"){res.writeHead(200,{"content-type":"application/json"});res.end('{"ok":true}');return;}
 if(req.url!=="/mcp"||req.method!=="POST"){res.writeHead(404);res.end("Not found");return;}
 if(!token||req.headers.authorization!==`Bearer ${token}`){res.writeHead(401);res.end("Unauthorized");return;}
 const mcp=createMcpServer();
 const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined});
 res.on("close",()=>{void transport.close();void mcp.close();});
 try{await mcp.connect(transport);await transport.handleRequest(req,res);}
 catch(e){if(!res.headersSent){res.writeHead(500);res.end(e instanceof Error?e.message:"MCP error");}}
});
http.listen(Number(process.env.PORT??process.env.MCP_PORT??4100),"0.0.0.0",()=>console.log("Bucks Reels MCP ready on /mcp"));
