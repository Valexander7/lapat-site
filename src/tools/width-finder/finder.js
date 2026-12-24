// Runs inside the page being checked. Everything it needs must stay inside this one function.
function widthFinder(){
  var id='lapat-width-finder',old=document.getElementById(id);
  if(old){old.remove();return}
  var root=document.documentElement,max=root.clientWidth,hits=[];
  // A wide item inside its own scrolling or clipped box can't push the page sideways.
  function boxed(e){for(var p=e.parentElement;p&&p!==document.body&&p!==root;p=p.parentElement){if(getComputedStyle(p).overflowX!=='visible'&&p.getBoundingClientRect().right+scrollX<=max+1)return true}return false}
  document.body.querySelectorAll('*').forEach(function(e){
    var r=e.getBoundingClientRect();
    if(r.width&&r.height&&r.right+scrollX>max+1&&getComputedStyle(e).position!=='fixed'&&!boxed(e))hits.push([e,r]);
  });
  // Point at the outermost cause, not everything inside it.
  var top=hits.filter(function(h){return!hits.some(function(o){return o[0]!==h[0]&&o[0].contains(h[0])&&o[1].right>=h[1].right-1})});
  var layer=document.createElement('div');layer.id=id;layer.style.cssText='position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';
  top.forEach(function(h){var r=h[1],b=document.createElement('div');b.style.cssText='position:absolute;box-sizing:border-box;border:4px solid #d6003d;left:'+(r.left+scrollX)+'px;top:'+(r.top+scrollY)+'px;width:'+r.width+'px;height:'+r.height+'px';layer.appendChild(b)});
  var n=document.createElement('div');n.setAttribute('role','status');n.style.cssText='position:fixed;left:10px;right:10px;bottom:10px;padding:12px 14px;background:#23206b;color:#fff;font:600 16px/1.4 system-ui,sans-serif;text-align:left';
  n.textContent=top.length?top.slice(0,3).map(function(h){var c=typeof h[0].className==='string'&&h[0].className.trim()?'.'+h[0].className.trim().split(/\s+/)[0]:'';return h[0].tagName.toLowerCase()+c+' goes '+Math.round(h[1].right+scrollX-max)+'px past the edge'}).join('. '):'Nothing goes past the edge at '+max+'px wide.';
  layer.appendChild(n);document.body.appendChild(layer);
}
