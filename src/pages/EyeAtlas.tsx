import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as T from 'three';
import { useLanguage } from '../hooks/useLanguage';

type Point = [number, number];
const arc = (r:number, start:number, end:number):Point[] =>
  Array.from({length:49}, (_,i) => {
    const a = start + (end-start)*i/48;
    return [r*Math.cos(a), r*Math.sin(a)];
  });
const shell = (r:number, inner:number, end:number) =>
  [...arc(r,.12,end), ...arc(inner,end,.12)];

// Axial position and radius of each cut surface, in schematic units.
const parts: [string,string,Point[],string,string,string][] = [
  ['Sclera','#cbd5e1',shell(1,.92,2.48),'Oq parda ko‘z olmasining shaklini saqlashga yordam beradi.','Склера помогает сохранять форму глазного яблока.','The sclera helps maintain the shape of the eyeball.'],
  ['Choroidea','#b45348',shell(.92,.86,2.46),'Tomirli parda to‘r pardaning tashqi qatlamlarini oziqlantiradi.','Сосудистая оболочка питает наружные слои сетчатки.','The choroid supplies the outer retinal layers.'],
  ['Retina','#ffbf68',shell(.86,.80,2.18),'To‘r parda fotoretseptorlari yorug‘likni elektr signallariga aylantiradi.','Фоторецепторы сетчатки преобразуют свет в электрические сигналы.','Retinal photoreceptors convert light into electrical signals.'],
  ['Corpus vitreum','#487eaa',[...arc(.799,0,2.18),[-.44,.39],[-.36,.20],[-.34,0]],'Shishasimon tana gavhar ortidagi bo‘shliqni to‘ldiradi.','Стекловидное тело заполняет полость за хрусталиком.','The vitreous fills the cavity behind the lens.'],
  ['Nervus opticus','#efae7c',[[.86,0],[.86,.11],[1.48,.14],[1.48,0]],'Ko‘ruv nervi to‘r pardadan miyaga axborot uzatadi.','Зрительный нерв передаёт информацию от сетчатки к мозгу.','The optic nerve carries information from the retina to the brain.'],
  ['Cornea','#75dafa',[[-.79,.615],[-.94,.49],[-1.06,.31],[-1.12,.15],[-1.14,0],[-1.08,0],[-1.06,.15],[-1,.29],[-.89,.46],[-.726,.565]],'Shox parda ko‘zga kirgan yorug‘likni sindiradi.','Роговица преломляет поступающий свет.','The cornea refracts incoming light.'],
  ['Iris','#16bba9',[[-.78,.17],[-.74,.17],[-.66,.53],[-.72,.54]],'Rangdor parda qorachiq diametrini o‘zgartiradi.','Радужка изменяет диаметр зрачка.','The iris changes pupil diameter.'],
  ['Lens','#bcf1ea',arc(1,0,Math.PI).map(([x,y])=>[-.55+.18*x,.385*y]),'Ko‘z gavhari shaklini o‘zgartirib, turli masofalarga fokuslanishga yordam beradi.','Хрусталик меняет форму для фокусировки на разных расстояниях.','The lens changes shape to focus at different distances.'],
];

function buildEye() {
  const eye = new T.Group();
  for(const [,color,profile] of parts){
    const group = new T.Group();
    const material = new T.MeshPhongMaterial({color, side:T.DoubleSide,shininess:24});
    const points = [...profile,profile[0]].map(([x,r])=>new T.Vector2(r,x));
    const wall = new T.Mesh(new T.LatheGeometry(points,40,Math.PI/2,Math.PI),material);
    wall.rotation.z = -Math.PI/2;
    group.add(wall);
    for(const sign of [-1,1]){
      const face = new T.Shape(profile.map(([x,r])=>new T.Vector2(x,sign*r)));
      group.add(new T.Mesh(new T.ShapeGeometry(face),material));
    }
    eye.add(group);
  }
  return eye;
}

export default function EyeAtlas(){
  const {language} = useLanguage();
  const index = language==='ru'?1:language==='en'?2:0;
  const t = (uz:string,ru:string,en:string)=>[uz,ru,en][index];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat,setFlat] = useState(false);
  const [active,select] = useState(2);
  const [angle,rotate] = useState(18);
  const [zoom,scale] = useState(100);
  const redraw = useRef<(i:number,a:number,z:number)=>void>(()=>{});
  useEffect(()=>{
    const el = canvas.current;
    if(!el || flat) return;
    const fallback = ()=>setFlat(true);
    let renderer:T.WebGLRenderer;
    try {
      if(!el.getContext('webgl2',{antialias:true})) return fallback();
      renderer = new T.WebGLRenderer({canvas:el,antialias:true});
    } catch { return fallback(); }
    el.addEventListener('webglcontextlost',fallback);
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
    renderer.setClearColor(0x0b1930);
    const scene = new T.Scene();
    const eye = buildEye();
    const camera = new T.OrthographicCamera(-1,1,1,-1,.1,12);
    camera.position.set(.12,0,5);
    const light = new T.DirectionalLight(0xffffff,2);
    light.position.set(-3,4,5);
    scene.add(eye,light,new T.AmbientLight(0xffffff,1.55));
    let current = [2,18,100];
    redraw.current = (i,a,z)=>{
      current=[i,a,z];
      const ratio = el.clientWidth / Math.max(1,el.clientHeight);
      const h = Math.max(1.16,1.47/ratio)*100/z;
      camera.left=-h*ratio; camera.right=h*ratio;
      camera.top=h; camera.bottom=-h;
      camera.updateProjectionMatrix();
      eye.rotation.y = a*Math.PI/180;
      eye.children.forEach((group,j)=>{
        const mat = (group.children[0] as T.Mesh<T.BufferGeometry,T.MeshPhongMaterial>).material;
        mat.emissive.setHex(j===i?0x994600:0);
        mat.color.set(parts[j][1]).multiplyScalar(j===i?1:.63);
      });
      renderer.render(scene,camera);
    };
    const resize = ()=>{
      renderer.setSize(el.clientWidth,el.clientHeight,false);
      redraw.current(current[0],current[1],current[2]);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return ()=>{
      observer.disconnect();
      el.removeEventListener('webglcontextlost',fallback);
      redraw.current=()=>{};
      eye.traverse(obj=>{if(obj instanceof T.Mesh) obj.geometry.dispose()});
      eye.children.forEach(group=>(group.children[0] as T.Mesh<T.BufferGeometry,T.MeshPhongMaterial>).material.dispose());
      renderer.dispose();
    };
  },[flat]);
  useEffect(()=>redraw.current(active,angle,zoom),[active,angle,zoom,flat]);

  return <main className="max-w-6xl mx-auto px-4 py-6 text-slate-900 dark:text-white">
    <Link className="font-bold text-teal-600" to="/models">← 3D Atlas</Link>
    <h1 className="text-3xl font-black mt-3">{t('Ko‘z olmasi','Глазное яблоко','Eyeball')} · <i>Bulbus oculi</i></h1>
    <p className="text-sm my-3">{t('Soddalashtirilgan kesim. O‘lchamlar shartli.','Упрощённый разрез без масштаба.','Simplified section, not to scale.')}</p>
    <div className="grid lg:grid-cols-[3fr_2fr] gap-4">
      <section className="min-w-0 bg-[#0b1930] rounded-3xl text-white overflow-hidden">
        {flat ? <>
          <p className="p-3 text-center">WebGL 2 {t('mavjud emas','недоступен','unavailable')} · 2D</p>
          <svg viewBox="-1.35 -1.2 3 2.4" aria-label="Bulbus oculi">
            {parts.map(([name,c,p],i)=><g key={name} fill={c} opacity={active===i?1:.55}>
              <polygon points={p.join(' ')}/><polygon transform="scale(1 -1)" points={p.join(' ')}/>
            </g>)}
          </svg>
        </> : <>
          <canvas ref={canvas} aria-label="Bulbus oculi 3D" className="block w-full h-[min(80vw,420px)]"/>
          <div className="grid gap-3 p-4 text-sm">
            <label className="flex gap-4">{t('Aylantirish','Поворот','Rotate')} <input className="min-w-0 flex-1 accent-teal-300" type="range" min="-75" max="75" value={angle} onChange={e=>rotate(+e.target.value)}/> {angle}°</label>
            <label className="flex gap-4">{t('Masshtab','Масштаб','Zoom')} <input className="min-w-0 flex-1 accent-teal-300" type="range" min="75" max="180" value={zoom} onChange={e=>scale(+e.target.value)}/> {zoom}%</label>
            <button className="bg-white/10 rounded-xl py-3" onClick={()=>{rotate(18);scale(100)}}>{t('Tiklash','Сброс','Reset')}</button>
          </div>
        </>}
      </section>
      <section>
        <div aria-live="polite" className="rounded-2xl p-5 bg-teal-50 text-teal-950 mb-4">
          <h2 className="text-xl font-bold mb-2">{parts[active][0]}</h2>
          {String(parts[active][3+index])}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {parts.map(([name,c],i)=><button key={name} aria-pressed={active===i} onClick={()=>select(i)}
            className="flex items-center gap-2 text-left text-sm font-semibold border border-slate-300 rounded-xl px-3 min-h-14 aria-pressed:bg-teal-700 aria-pressed:text-white">
            <span className="rounded-full w-3 h-3 shrink-0" style={{background:c}}/>{name}</button>)}
        </div>
        <Link className="block my-4 underline" to="/topic/sem_3_top_8">{t('3-semestr · 8-mavzu','Семестр 3 · Тема 8','Semester 3 · Topic 8')}</Link>
        <p className="text-sm">{t('Qo‘shimcha o‘qish','Для чтения','Further reading')} · OpenStax, Anatomy and Physiology 2e, §14.1 Sensory Perception.</p>
      </section>
    </div>
  </main>;
}
