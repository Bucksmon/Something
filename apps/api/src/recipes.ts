import OpenAI from "openai";
import { nanoid } from "nanoid";
import { editRecipeSchema, type EditRecipe, type VariationRequest } from "@bucks/shared";

const names=["Bold opening","Clean subtitles","Punch-in emphasis","Cinematic warmth","High-energy cut","Minimal editorial","Bright social","Top headline","Lower-third","Cool contrast","Slow and deliberate","Creator style","Keyword focus","Soft contrast","Center-stage","Fast hook","Monochrome","Warm highlights","Punchy colour","Quiet premium"];
function localRecipes(req:VariationRequest):EditRecipe[]{
 const accents=["white","yellow","cyan"] as const, positions=["bottom","top","middle"] as const,crops=["center","top","bottom"] as const;
 return Array.from({length:req.count},(_,i)=>editRecipeSchema.parse({id:nanoid(10),title:names[i]??`Variation ${i+1}`,hook:req.captionText||["Watch this","A quick look","Here's the detail","You need to see this","The best part"][i%5],format:req.format,crop:crops[i%3],speed:[1,1.04,.96,1.08,.92][i%5],brightness:[-.04,.02,.06,0,-.02][i%5],saturation:[1,1.12,.88,1.2,1.04][i%5],contrast:[1,1.05,.96,1.1,.9][i%5],textPosition:positions[i%3],accent:accents[i%3],mute:!req.keepOriginalAudio&&i%5===4}));
}
export async function generateRecipes(req:VariationRequest):Promise<EditRecipe[]>{
 if(!process.env.OPENAI_API_KEY)return localRecipes(req);
 if(!process.env.OPENAI_MODEL)throw new Error("Set OPENAI_MODEL to a model available to your API account.");
 const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,baseURL:process.env.OPENAI_BASE_URL});
 const response=await client.chat.completions.create({model:process.env.OPENAI_MODEL,temperature:.9,response_format:{type:"json_object"},messages:[
  {role:"system",content:"You are a short-form video editor. Return JSON only with a variations array containing exactly the requested number of edit recipes. Keep edits executable with FFmpeg. Vary crop, speed, brightness, saturation, contrast, text position and accent. Never invent source footage."},
  {role:"user",content:JSON.stringify({request:req,recipeFields:["title","hook","format","crop","speed","brightness","saturation","contrast","textPosition","accent","mute"]})}
 ]});
 const raw=response.choices[0]?.message.content;if(!raw)throw new Error("The model returned no edit plan.");
 const items=(JSON.parse(raw) as {variations?:unknown[]}).variations;
 if(!Array.isArray(items)||items.length!==req.count)throw new Error("AI response did not contain the requested number of variations.");
 return items.map(item=>editRecipeSchema.parse({id:nanoid(10),...item,format:req.format}));
}
