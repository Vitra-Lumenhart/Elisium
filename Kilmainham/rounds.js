import * as T from 'three';
export const lines={
 gate:[['guide','Dublin, 1879. They have given you until the ninth bell.'],['vale','Miss Finch! A witness from the city.'],['finch','Give them time, Eamon. They’ve only just come in.'],['mara','Your Grace! They’ve brought the blankets.'],['finch','Mm. Did they give you both blankets?'],['mara','One. The other has my name on it, apparently.'],['vale','The register says two.'],['finch','Then we’ll take the register upstairs and see if it keeps her warm.'],['guide','Follow the compass to the Crossing. Look for the ledger.']],
 hall:[['pike','The city wants a clean copy by tonight.'],['mara','I crossed after supper. You left me out.'],['finch','Who had the book when the trays went up?'],['pike','I had it. The pen was frozen.'],['mara','You could put that in the book.'],['guide','Choose what survives in the crossing ledger.']],
 chapel:[['aidan','If I say a name here, they’ll hear it in the street.'],['finch','Ask the families first.'],['aidan','One of them came here to be heard.'],['finch','Then begin by hearing her.'],['guide','Take the chapel testimony. The hearing needs both decisions.']],
 hearing:[['ivo','Is my name on the page?'],['finch','You can ask them to read it back.'],['ivo','I want to hear where they stopped writing.'],['guide','The city is listening. Deliver the record or ask for more time.']]
};
export function rounds(scene,camera,state,dialog){
 const f=new T.Group();scene.add(f);
 const plum=0x713556,ink=0x241e29,skin=0xdfac89;
 function part(g,c,x,y,z,parent=f){const o=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.79}));o.position.set(x,y,z);parent.add(o);o.castShadow=true;return o}
 function oval(c,x,y,z,a,b,d,parent){const o=part(new T.SphereGeometry(1,12,9),c,x,y,z,parent);o.scale.set(a,b,d);return o}
 const limbs=[];
 for(const side of [-1,1]){
 const leg=new T.Group(),arm=new T.Group();f.add(leg,arm);leg.position.set(side*.105,.76,0);arm.position.set(side*.23,1.31,0);
 oval(ink,0,-.34,0,.08,.35,.08,leg);oval(ink,0,-.69,.05,.088,.068,.157,leg);
 oval(plum,0,-.21,0,.077,.26,.086,arm);oval(skin,0,-.47,0,.056,.09,.065,arm);
 limbs.push({leg,arm,side});
 part(new T.TorusGeometry(.058,.009,6,16),0x573221,.069*side,1.581,.149);
 oval(ink,.069*side,1.58,.143,.014,.018,.015)
 }
 part(new T.CylinderGeometry(.17,.29,.53,14),0x42283a,0,.68,0);
 oval(plum,0,1.131,0,.226,.335,.164);oval(skin,0,1.56,0,.16,.204,.154);
 oval(0x938077,0,1.66,-.046,.176,.146,.157);oval(0x877469,0,1.64,-.199,.108,.107,.104);
 oval(0xd99348,0,1.403,0,.178,.065,.172);oval(0xd99348,.068,1.25,.163,.046,.165,.029);
 part(new T.BoxGeometry(.035,.012,.01),ink,0,1.586,.153);
 const box=document.createElement('div');box.id='speech';box.setAttribute('aria-live','polite');document.body.append(box);
 const names={vale:'Eamon Vale',pike:'Warden Pike',finch:'Miss Beatrice Finch',mara:'Mara Keane',ivo:'Ivo Byrne',aidan:'Brother Aidan',guide:'The Ninth Bell'};
 const read=document.createElement('button'),hud=document.querySelector('#hud');let audio=false;
 const synth=window.speechSynthesis;
 function say(){if(audio&&box.textContent){synth.cancel();const u=new SpeechSynthesisUtterance(box.lastChild.textContent);u.lang='en-IE';synth.speak(u)}}
 if(synth&&window.SpeechSynthesisUtterance){read.textContent='Read aloud';read.style.cssText='pointer-events:auto;font-size:12px;padding:4px 10px';hud.append(read);read.onclick=()=>{audio=!audio;read.textContent=audio?'Mute reader':'Read aloud';if(audio)say();else synth.cancel()}}
 let last='',elapsed=0,idx=-1,actor='',stride=0,started=false;
 const v=new T.Vector3(),target=new T.Vector3();
 return (dt,cast)=>{
 const n=state.node;
 if(!started){f.position.set(1.9,0,14);started=true}
 if(dialog.open||state.trip){box.hidden=true;if(audio&&synth.speaking)synth.cancel();return}
 if(n!==last){last=n;idx=-1;elapsed=0;box.textContent=''}
 elapsed+=dt;const i=Math.floor(elapsed/5);
 const [x,z]=({gate:[-1.55,13.1],hall:[-1.45,6.65],chapel:[1.55,-1.8],hearing:[2,-26.8]})[n];
 target.set(x,0,z);const dist=target.distanceTo(f.position),step=Math.min(dist,dt*1.45);
 if(dist>.01){f.rotation.y=Math.atan2(x-f.position.x,z-f.position.z);f.position.lerp(target,step/dist);stride+=step*6.4}
 else f.rotation.y=x<0?-1.1:1.1;
 for(const l of limbs){l.leg.rotation.x=l.side*Math.sin(stride)*.46*Math.min(1,dist*4);l.arm.rotation.x=-.7*l.leg.rotation.x}
 if(i!==idx){idx=i;box.textContent='';const cue=lines[n][i];if(cue){actor=cue[0];const b=document.createElement('b'),s=document.createElement('span');b.textContent=names[actor];s.textContent=cue[1];box.append(b,s);say()}}
 box.hidden=!box.textContent;if(box.hidden)return;
 const o=actor==='finch'?f:cast?.objects.get(actor);let left=innerWidth/2,top=innerHeight-47;
 if(o&&innerWidth>720){v.copy(o.position);v.y+=2.13;v.project(camera);
 if(v.z<1&&v.z>0&&Math.abs(v.x)<.96&&Math.abs(v.y)<.9){left=Math.max(158,Math.min(innerWidth-158,(1+v.x)*innerWidth/2));top=Math.max(125,(1-v.y)*innerHeight/2);if(left<465&&top<hud.offsetHeight+140)top=innerHeight-47}}
 box.style.left=left+'px';box.style.top=top+'px';
 }
}
