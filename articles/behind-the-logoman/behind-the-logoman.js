(() => {
 const dialog = document.querySelector('#mpls-viewer'), img = document.querySelector('#mpls-viewer-img'), title = document.querySelector('#mpls-viewer-title'), zoom = document.querySelector('#mpls-zoom'), close = document.querySelector('#mpls-close'), stage = dialog.querySelector('.mpls-viewer-image');
 let trigger;
 function reset() { dialog.classList.remove('zoomed'); zoom.setAttribute('aria-pressed','false'); zoom.textContent='Actual size'; stage.scrollLeft=stage.scrollTop=0; }
 document.querySelectorAll('.mpls-expand').forEach(link => {
   link.addEventListener('click', event => {
     if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
     event.preventDefault(); trigger=link; reset();
     const pair = link.closest('.mpls-logo-pair');
     dialog.classList.toggle('paired', Boolean(pair));
     if (pair) {
       title.textContent = 'Logo comparison — Card and pregame photo';
       img.hidden = true;
       const comparison = document.createElement('div');
       comparison.className = 'mpls-viewer-pair';
       pair.querySelectorAll('figure').forEach(figure => {
         const panel = document.createElement('figure');
         const label = document.createElement('figcaption');
         label.textContent = figure.querySelector('figcaption').textContent;
         const source = figure.querySelector('img');
         const image = document.createElement('img');
         image.src = figure.querySelector('a').getAttribute('href');
         image.alt = source.alt;
         panel.append(label, image);
         comparison.append(panel);
       });
       stage.append(comparison);
     } else {
       img.hidden = false;
       title.textContent=link.dataset.comparison;
       img.src=link.getAttribute('href'); img.alt=link.querySelector('img').alt;
     }
     dialog.showModal(); close.focus();
   });
 });
 zoom.addEventListener('click', () => {const active=dialog.classList.toggle('zoomed'); zoom.setAttribute('aria-pressed',String(active)); zoom.textContent=active?'Fit screen':'Actual size'; stage.scrollLeft=stage.scrollTop=0; });
 close.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{reset(); img.removeAttribute('src'); img.hidden=false; stage.querySelector('.mpls-viewer-pair')?.remove(); dialog.classList.remove('paired'); if(trigger)trigger.focus();});
 document.querySelectorAll('.article-main img').forEach(image=>{image.draggable=false; image.addEventListener('contextmenu',e=>e.preventDefault());});
})();
