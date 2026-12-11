import React, { useRef } from "react";
import { ImagePlus, Trash2, Camera } from "lucide-react";
import toast from "react-hot-toast";
import { Btn } from "../common/ui";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

// pick one image, check it, hand back the file; shows a preview and a remove button
export default function ImagePicker({ src, shape = "square", size = 96, onPick, onRemove, label, hint, canRemove }) {
  const input = useRef(null);
  const choose = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!TYPES.includes(f.type)) return toast.error("Use a PNG, JPG, WebP or GIF image");
    if (f.size > MAX_BYTES) return toast.error("Image is too large. Keep it under 3 MB");
    onPick(f);
  };
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => input.current?.click()} className={`relative group shrink-0 overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center ${shape === "round" ? "rounded-full" : "rounded-xl"}`} style={{ width: size, height: size }} aria-label={label}>
        {src ? <img src={src} alt="" className={`w-full h-full ${shape === "round" ? "object-cover" : "object-contain p-2"}`} /> : <ImagePlus className="w-6 h-6 text-slate-400" />}
        <span className="absolute inset-0 bg-slate-900/50 text-white text-xs font-medium opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex items-center justify-center gap-1.5"><Camera className="w-4 h-4" />Change</span>
      </button>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Btn variant="light" icon={ImagePlus} onClick={() => input.current?.click()}>{src ? "Replace" : "Upload"}</Btn>
          {src && canRemove !== false && <Btn variant="light" icon={Trash2} onClick={onRemove}>Remove</Btn>}
        </div>
        <p className="text-xs text-slate-500 mt-2">{hint}</p>
      </div>
      <input ref={input} type="file" accept={TYPES.join(",")} className="hidden" onChange={choose} />
    </div>
  );
}
