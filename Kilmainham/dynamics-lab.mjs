export const BENCHMARKS=Object.freeze({
  "version": "KD-R001",
  "baseline": "2dd2959749d897d5c1e90ba0c21b24cdd48d6e40",
  "coordinateSystem": "Three.js world metres; +Y up; hall extends toward -Z",
  "resolution": [
    960,
    720
  ],
  "cameraCalibration": "Initial geometric estimates; immutable IDs, pose revisions must be recorded; no claimed photo registration",
  "references": [
    {
      "id": "KD-A01",
      "name": "The Skylight",
      "author": "Chester.santos",
      "license": "https://creativecommons.org/licenses/by-sa/4.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Kilmainham_Gaol_Prison_-_stairs.JPG",
      "image": "https://upload.wikimedia.org/wikipedia/commons/a/a0/Kilmainham_Gaol_Prison_-_stairs.JPG",
      "sha1": "5c3fdbf86c2246c48b8c4f2bbab6c4bf47412794",
      "position": [
        0,
        1.7,
        4.8
      ],
      "target": [
        0,
        10,
        -9
      ],
      "fov": 65,
      "weather": "day",
      "seconds": 0,
      "aim": "axial stair and luminous vault"
    },
    {
      "id": "KD-B01",
      "name": "The Iron Theatre",
      "author": "Adam Jones",
      "license": "https://creativecommons.org/licenses/by-sa/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Detail_of_Interior_of_Kilmainham_Gaol_-_Kilmainham_-_Dublin_-_Ireland_-_03_(29643505658).jpg",
      "image": "https://upload.wikimedia.org/wikipedia/commons/5/53/Detail_of_Interior_of_Kilmainham_Gaol_-_Kilmainham_-_Dublin_-_Ireland_-_03_%2829643505658%29.jpg",
      "sha1": "5f7ebaac66612497b50a1efb934317996ec448a9",
      "position": [
        -4.7,
        1.7,
        -13
      ],
      "target": [
        4,
        10,
        -20
      ],
      "fov": 65,
      "weather": "day",
      "seconds": 25,
      "aim": "oblique vault, dark iron against bright masonry; actual spiral stair differs"
    },
    {
      "id": "KD-C01",
      "name": "The Night Watch",
      "author": "Sean Munson",
      "license": "https://creativecommons.org/licenses/by-sa/2.0/",
      "source": "https://commons.wikimedia.org/wiki/File:Kilmainham_Jail.jpg",
      "image": "https://upload.wikimedia.org/wikipedia/commons/8/8a/Kilmainham_Jail.jpg",
      "sha1": "2cf10d96c224ca9937a87d32863ebfdeb0e4a68e",
      "position": [
        0,
        1.7,
        18
      ],
      "target": [
        0,
        9,
        -10
      ],
      "fov": 60,
      "weather": "twilight",
      "seconds": 0,
      "aim": "axial wide hall, lamp pools and dark blue sky; twilight is not yet physical night"
    }
  ],
  "supplemental": {
    "source": "https://www.katekoenigphotography.com/my-irish-adventure/kilmainhamgaol",
    "author": "Kate Koenig",
    "rights": "link only; redistribution not verified"
  }
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4};
export function imageMetrics(data,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||data.length!==w*h*4)throw Error('invalid RGBA image');
 const a=new Float64Array(w*h);let shadow=0,clip=0,mean=0,edge=0,warm=0;
 const tiles=Array.from({length:9},()=>({sum:0,count:0}));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=i*4,r=lin(data[k]),g=lin(data[k+1]),b=lin(data[k+2]),v=.2126*r+.7152*g+.0722*b;a[i]=v;mean+=v;shadow+=v<.01;clip+=v>.98;warm+=r-b;const t=tiles[Math.floor(y*3/h)*3+Math.floor(x*3/w)];t.sum+=v;t.count++;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x;if(x)edge+=Math.abs(a[i]-a[i-1]);if(y)edge+=Math.abs(a[i]-a[i-w]);}
 const sorted=a.slice().sort(),q=p=>sorted[Math.floor(p*(sorted.length-1))];return {mean:mean/a.length,p05:q(.05),p50:q(.5),p95:q(.95),displayContrastStops:Math.log2((q(.95)+1e-4)/(q(.05)+1e-4)),shadowFraction:shadow/a.length,nearWhiteFraction:clip/a.length,edgeEnergy:edge/(2*w*h-w-h),warmCoolIndex:warm/a.length,tiles:tiles.map(t=>t.sum/t.count)};
}
export function mountLab({camera,renderer,scene,fieldLight,review,shaderFallback}){
 let station=BENCHMARKS.references[0],time=0,mode='day',gentle=true;
 const draw=()=>{fieldLight?.update(time*1000);camera.updateMatrixWorld(true);renderer.render(scene,camera);};
 const setCamera=id=>{const s=BENCHMARKS.references.find(x=>x.id===id);if(!s)throw Error('unknown benchmark '+id);station=s;camera.position.set(...s.position);camera.lookAt(...s.target);camera.fov=s.fov;camera.updateProjectionMatrix();return s;};
 const setWeather=(weather='day',soft=true)=>{if(!fieldLight?.labReset)throw Error('lighting lab unavailable');fieldLight.labReset(weather,soft);time=0;mode=weather;gentle=soft;draw();};
 const step=seconds=>{if(!Number.isFinite(seconds)||seconds<0||seconds>1800)throw Error('invalid time step');time+=seconds;draw();return sample();};
 const sample=()=>({station:station.id,seconds:time,mode,gentle,camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,aspect:camera.aspect},light:fieldLight?.state||null,exposure:renderer.toneMappingExposure,render:{...renderer.info.render},memory:{...renderer.info.memory},assets:structuredClone(review),shaderFallback:shaderFallback()});
 const captureFrame=()=>{draw();const c=renderer.domElement,out=document.createElement('canvas');out.width=320;out.height=240;const ctx=out.getContext('2d',{willReadFrequently:true});ctx.drawImage(c,0,0,320,240);return {state:sample(),metrics:imageMetrics(ctx.getImageData(0,0,320,240).data,320,240),png:c.toDataURL('image/png')};};
 renderer.setAnimationLoop(null);renderer.setPixelRatio(1);renderer.setSize(...BENCHMARKS.resolution,false);camera.aspect=4/3;setCamera(station.id);setWeather();
 return Object.freeze({describe:()=>BENCHMARKS,setCamera,setWeather,step,sample,captureFrame,runExperiment:id=>{const s=setCamera(id);setWeather(s.weather);step(s.seconds);return captureFrame();}});
}
