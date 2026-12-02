import{c as y}from"./index-DsCK3Add.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g=[["path",{d:"M16 5h6",key:"1vod17"}],["path",{d:"M19 2v6",key:"4bpg5p"}],["path",{d:"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5",key:"1ue2ih"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}]],E=y("image-plus",g);/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],m=y("users",u);async function U(e,t=30){const n=e.type.startsWith("video/"),r=e.type.startsWith("image/");if(!n&&!r)throw new Error("UNSUPPORTED_FILE_TYPE");if(n){const c=t*1024*1024;if(e.size>c)throw new Error(`VIDEO_TOO_LARGE:${t}`);return{dataUrl:await d(e),mediaType:"video",sizeBytes:e.size}}try{const c=await d(e),s=await w(c,1440,.82),a=Math.round(s.length*3/4);return{dataUrl:s,mediaType:"image",sizeBytes:a}}catch{return{dataUrl:await d(e),mediaType:"image",sizeBytes:e.size}}}function d(e){return new Promise((t,n)=>{const r=new FileReader;r.onload=()=>t(String(r.result)),r.onerror=()=>n(new Error("FILE_READ_FAILED")),r.readAsDataURL(e)})}function w(e,t,n){return new Promise((r,c)=>{const s=new Image;s.onload=()=>{let{width:a,height:o}=s;(a>t||o>t)&&(a>=o?(o=Math.round(o*t/a),a=t):(a=Math.round(a*t/o),o=t));const i=document.createElement("canvas");i.width=a,i.height=o;const p=i.getContext("2d");if(!p){r(e);return}p.drawImage(s,0,0,a,o);const h=i.toDataURL("image/webp",n);r(h.startsWith("data:image/webp")?h:i.toDataURL("image/jpeg",n))},s.onerror=()=>c(new Error("IMAGE_DECODE_FAILED")),s.src=e})}export{E as I,m as U,U as p};
