(()=>{
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const play=v=>v.play().catch(()=>{});
const io=new IntersectionObserver(es=>es.forEach(e=>{
 const v=e.target;
 if(!e.isIntersecting||reduce)v.pause();else if(!v.ended)play(v);
}),{threshold:0.15});
document.querySelectorAll('video.pv:not(.compare4 video),.harbour video').forEach(v=>io.observe(v));
document.querySelectorAll('.demo4 input').forEach(r=>{
 // one slider, 0 = clear lens, 100 = cloudy lens: fades in the glare-and-halo film and winds the flower film back from vivid to faded
 // night street: either one film holding the clear street (top half) and the cloudy street (bottom half), drawn to a canvas so the two
 // can never drift apart, or (when there is no film) two stills with the cloudy one fading in
 const box=r.closest('.demo4'),night=box.querySelector('video.src4'),cv=box.querySelector('canvas'),cloudy=box.querySelector('img.cloudy4'),flowers=box.querySelector('figure:last-child video');
 let moved=false,t=0;const cx=cv&&cv.getContext('2d');
 const paint=()=>{if(cloudy){cloudy.style.opacity=t;return}if(night.readyState<2)return;const w=night.videoWidth,h=night.videoHeight/2;cx.globalAlpha=1;cx.drawImage(night,0,0,w,h,0,0,cv.width,cv.height);if(t>0){cx.globalAlpha=t;cx.drawImage(night,0,h,w,h,0,0,cv.width,cv.height)}};
 const loop=()=>{paint();if(night.requestVideoFrameCallback)night.requestVideoFrameCallback(loop);else requestAnimationFrame(loop)};
 const update=()=>{t=+r.value/100;paint();if(flowers.duration)flowers.currentTime=(1-t)*(flowers.duration-.05)};
 r.addEventListener('input',()=>{moved=true;update()});
 if(night){io.observe(night);night.addEventListener('loadeddata',paint);loop()}
 flowers.loop=false;flowers.onloadedmetadata=update;flowers.preload='auto';flowers.load();
 update();
 // nobody has to guess it moves: the first time it scrolls into view it glides to the middle once
 if(!reduce)new IntersectionObserver((es,o)=>{if(!es[0].isIntersecting)return;o.disconnect();const t0=performance.now();
  const step=n=>{if(moved)return;const k=Math.min((n-t0)/1600,1);r.value=Math.round(55*(1-Math.pow(1-k,3)));update();if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)},{threshold:.6}).observe(r);
});
})();
