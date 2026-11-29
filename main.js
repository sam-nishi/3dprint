// Scroll depth effect for the hero: desktop only, skipped on touch/small screens and reduced-motion.
(function(){
  var h=document.querySelector('.hero');
  if(!h||!matchMedia('(min-width:900px) and (hover:hover)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var t=false;
  addEventListener('scroll',function(){
    if(t)return;t=true;
    requestAnimationFrame(function(){
      h.style.setProperty('--p',Math.min(scrollY/innerHeight,1).toFixed(3));t=false;
    });
  },{passive:true});
})();
