const code='javascript:'+encodeURIComponent('('+widthFinder.toString()+')()'),st=document.getElementById('status'),mark=document.getElementById('mark');
mark.href=code;
mark.addEventListener('click',e=>{e.preventDefault();st.textContent='Drag it to your bookmarks bar, then click it on another page.'});
document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(code);st.textContent='Copied.'}catch{st.textContent='Your browser blocked copying. Drag the button instead.'}};
document.getElementById('run').onclick=()=>document.getElementById('demo').contentWindow.widthFinder();
