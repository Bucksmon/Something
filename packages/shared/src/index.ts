import { z } from "zod";

export const variationRequestSchema = z.object({
  count: z.number().int().min(5).max(20).default(10),
  format: z.enum(["9:16", "16:9", "1:1"]).default("9:16"),
  style: z.enum(["mixed", "visual", "captions", "creative"]).default("mixed"),
  captionText: z.string().max(500).optional(),
  keepOriginalAudio: z.boolean().default(true)
});
export const editRecipeSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(80),
  hook: z.string().max(120).optional(),
  format: z.enum(["9:16", "16:9", "1:1"]),
  crop: z.enum(["center", "top", "bottom"]),
  speed: z.number().min(.75).max(1.25),
  brightness: z.number().min(-.2).max(.2),
  saturation: z.number().min(.5).max(1.5),
  contrast: z.number().min(.8).max(1.2),
  textPosition: z.enum(["top", "middle", "bottom"]),
  accent: z.enum(["white", "yellow", "cyan"]),
  mute: z.boolean()
});
export type VariationRequest = z.infer<typeof variationRequestSchema>;
export type EditRecipe = z.infer<typeof editRecipeSchema>;
export interface Project {
  id:string; originalName:string; sourcePath:string; createdAt:string;
  status:"uploaded"|"planning"|"queued"|"rendering"|"completed"|"failed";
  variations:Array<EditRecipe & {status:"queued"|"rendering"|"completed"|"failed";outputPath?:string;error?:string}>;
}
