"use client";
import { useEffect } from "react";
import { PRODUCTS } from "@/components/stage/cast";
import { paintLabels, paintRelief, tag } from "@/components/stage/labels";
import { MODELS } from "@/components/stage/products";
import { SKINS } from "@/components/stage/soft-geometry";
const b64 = (a: ArrayLike<number> & { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }) => {
  const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
};
/**
 * Every product's mesh and the label sheet, for the shop pictures made in Blender. Copy this file to
 * apps/web/src/app/stage-lab/page.tsx, start the dev server and run export.mjs; delete it afterwards.
 */
export default function Export() {
  useEffect(() => {
    void (async () => {
      const font = getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";
      await document.fonts.load(`800 40px ${font}`);
      const products = PRODUCTS.map(({ id }) => {
        const g = MODELS[id].geometry();
        return { id, position: b64(g.getAttribute("position").array as Float32Array), normal: b64(g.getAttribute("normal").array as Float32Array), uv: b64(g.getAttribute("uv").array as Float32Array), made: b64(g.getAttribute("made").array as Float32Array), index: b64(Uint32Array.from(g.getIndex()!.array)) };
      });
      Object.assign(window, { __export: { skins: SKINS, products, tags: PRODUCTS.map((_, i) => tag(i)), labels: paintLabels(font, 4096).toDataURL("image/png"), relief: paintRelief(2048).toDataURL("image/png") } });
      document.body.dataset.export = "done";
    })();
  }, []);
  return null;
}
