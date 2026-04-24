export function generateBookmarkletCode(token: string, origin: string): string {
  const js = `
var t="${token}";
var h="${origin}";
var d=document;
var o=d.getElementById("stash-bm");
if(o)o.remove();
o=d.createElement("div");
o.id="stash-bm";
o.onclick=function(){o.remove()};
o.style.cssText="position:fixed;top:16px;right:16px;z-index:2147483647;max-width:320px;padding:16px;background:rgba(9,9,11,0.95);border:1px solid rgba(63,63,70,0.5);border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.5);font-family:system-ui,-apple-system,sans-serif;color:#f4f4f5;font-size:13px;line-height:1.5;cursor:pointer;transition:opacity 0.2s";
var st=d.createElement("style");
st.textContent="@keyframes stash-spin{to{transform:rotate(360deg)}}";
o.appendChild(st);
o.innerHTML+='<div style="display:flex;align-items:center;gap:8px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" style="animation:stash-spin 1s linear infinite;flex-shrink:0"><circle cx="12" cy="12" r="10" stroke="#71717a" stroke-width="3" opacity="0.3"></circle><path d="M4 12a8 8 0 018-8" stroke="#f4f4f5" stroke-width="3" stroke-linecap="round"></path></svg><span>Saving to Stash\\u2026</span></div>';
d.body.appendChild(o);
fetch(h+"/api/bookmarks",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+t},body:JSON.stringify({url:location.href})}).then(function(r){return r.json()}).then(function(j){if(j.success){var b=j.data;var s=b.summary||"";if(s.length>120)s=s.substring(0,120)+"\\u2026";var tags="";if(b.tags&&b.tags.length){tags='<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px">'+b.tags.map(function(tg){return'<span style="padding:2px 8px;border-radius:99px;background:rgba(59,130,246,0.15);color:#60a5fa;font-size:11px">'+tg+"</span>"}).join("")+"</div>"}o.innerHTML='<div style="margin-bottom:8px;font-weight:600;color:#a1a1aa;font-size:11px;text-transform:uppercase;letter-spacing:0.05em">Saved to Stash</div><div style="font-weight:500;margin-bottom:6px;color:#f4f4f5">'+((b.title||b.url).substring(0,80))+"</div>"+(s?'<div style="color:#a1a1aa;font-size:12px">'+s+"</div>":"")+tags}else{o.innerHTML='<div style="color:#f87171">Error: '+(j.error||"Failed to save")+"</div>"}setTimeout(function(){o.style.opacity="0";setTimeout(function(){o.remove()},200)},4000)}).catch(function(){o.innerHTML='<div style="color:#f87171">Failed to connect to Stash</div>';setTimeout(function(){o.style.opacity="0";setTimeout(function(){o.remove()},200)},4000)})
`.replace(/\n/g, "").replace(/\s{2,}/g, " ").trim();

  return "javascript:void(function(){" + js + "}())";
}
