import * as T from './vendor/three.module.min.js'
const {cos,sin,PI,exp}=Math
const fall=(x,w)=>exp(-((x/w)**2))
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=x=>clamp(x)**2*(3-2*clamp(x))
export function makeHead(head,index,keep,face,cloth,kit){
 // Hood opening, lining, folded seam, crown, nape and back. The open edge
 // rolls over the forehead and falls away from the jaw to clear the bite.
 const sections=[
  [.087,.112,.006],[.094,.121,.064],[.102,.139,.108],[.105,.141,.111],
  [.111,.149,.106],[.119,.157,.088],[.126,.165,.062],[.124,.172,.028],
  [.136,.176,-.008],[.13,.168,-.052],[.12,.153,-.088],[.099,.129,-.119],
  [.074,.103,-.136],[.04,.061,-.148],[.001,.001,-.15]
 ]
 const colors=[],xyz=[],uv=[],tri=[]
 const N=100
 for(let k=0;k<sections.length;k++)for(let i=0;i<=N;i++){
  const a=2*PI*i/N,s=sin(a),c=cos(a),[rx,ry,z]=sections[k]
  const fold=(.0035*sin(6*a+.59*k)+.0015*cos(17*a-.25*k)+.00085*sin(29*a+k*.34))*Math.min(1,k*.4,(14-k)*.4)
  const rim=Math.max(0,1-k/9)
  xyz.push(s*(rx+fold)*.953,c*(ry+fold)*.96-.015-.023*Math.max(0,-c)**2,
   z+rim*(.042*c-.034*s*s+.004*sin(7*a))+.009*sin(2*a)*sin(PI*k/14))
  const shade=k<3?.038:k===3?.38:k===4?.71:.59+.16*c
  colors.push(shade,shade,shade)
  uv.push(.012+.472*i/N,.014+.40*k/14)
  if(i<N&&k<sections.length-1){
   const b=k*(N+1)+i
   tri.push(b,b+N+1,b+1,b+N+1,b+N+2,b+1)
  }
 }
 function buffer(pos,tex,col,idx){
  const g=keep(new T.BufferGeometry())
  g.setIndex(idx)
  for(const [key,values,n] of [['position',pos,3],['uv',tex,2],['color',col,3]])g.setAttribute(key,new T.Float32BufferAttribute(values,n))
  g.computeVertexNormals()
  return g
 }
 const hood=buffer(xyz,uv,colors,tri)
 const hoodMat=keep(new T.MeshPhongMaterial({map:cloth,bumpMap:cloth,bumpScale:.0018,side:T.DoubleSide,vertexColors:true,color:index?0x41819e:0xab957d,specular:0x20201f}))
 head.add(new T.Mesh(hood,hoodMat))
 const lining=keep(new T.MeshPhongMaterial({map:kit,color:0x100d0b}))
 const inset=new T.Mesh(keep(new T.SphereGeometry(1,32,28)),lining)
 inset.scale.set(.108,.151,.117);inset.position.set(0,-.013,-.034);head.add(inset)
 const pos=[],tex=[],col=[],idx=[],bite=[]
 const resolution=108
 for(let row=0;row<=resolution;row++){
  const v=row/resolution
  for(let i=0;i<=resolution;i++){
   const a=(i/resolution-.5)*PI,side=sin(a),forward=cos(a)
   const u=.51+side*.49,x=side*(index?.079:.086)*(1-.31*ramp((v-.67)/.34))
   const y=.068-.202*v+.059*(1-ramp(v/.15))*(1-side*side)+.042*ramp((v-.78)/.22)*side*side
   const spot=(cx,cy,w,h)=>fall(u-cx,w)*fall(v-cy,h)
   const eyes=index?.266:.249
   const mouth=index?.741:.717
   let z=.011+forward**.69*(.085+.006*sin(PI*v))-.018*ramp((v-.84)/.18)
   for(const dir of [-1,1]){
    const center=.51+dir*.222
    z+=.009*spot(center,eyes-.075,.147,.05)-.012*spot(center,eyes,.117,.075)
    z+=.006*spot(center,eyes,.06,.035)+.01*spot(center+dir*.071,.41,.13,.09)
    z-=.012*spot(center+dir*.112,.579,.105,.129)
    z+=.009*spot(.51+dir*.089,.483,.038,.043)-.004*spot(.51+dir*.093,.522,.023,.02)
   }
   z+=.019*spot(.51,.36,.076,.183)+.023*spot(.51,.498,.087,.061)
   z+=.007*spot(.51,mouth-.079,.146,.039)+.008*spot(.51,mouth+.08,.14,.037)
   z-=.015*spot(.51,mouth,.126,.05)
   z+=.011*spot(.51,.911,.15,.062)
   z-=.049*(1-ramp(v/.135))+.045*ramp((v-.933)/.067)
   pos.push(x,y,z);tex.push(u,1-v)
   const shade=(.27+.73*forward)*(.025+.975*ramp(v*4.4))*(1-.97*ramp((v-.844)*6.7))
   col.push(shade,shade,shade)
   const jaw=ramp((v-mouth+.008)*10)
   bite.push(x,y-.012*jaw,z-.006*jaw)
   if(row<resolution&&i<resolution){
    const b=row*(resolution+1)+i
    idx.push(b,b+resolution+1,b+1,b+1,b+resolution+1,b+resolution+2)
   }
  }
 }
 const geo=buffer(pos,tex,col,idx)
 geo.morphAttributes.position=[new T.Float32BufferAttribute(bite,3)]
 const material=keep(new T.MeshPhongMaterial({map:face,bumpMap:face,bumpScale:.0013,vertexColors:true,color:0xe3eff2,emissive:0x212429,emissiveMap:face,specular:0x18181a,shininess:27}))
 const mesh=new T.Mesh(geo,material)
 head.add(mesh)
 // Wet strands sweep under the hood rim. Shared geometry keeps this to one draw.
 let seed=index?14667:1209
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const hair=[],hairUV=[],pigment=[],hairTris=[]
 for(let clump=0;clump<58;clump++){
  const side=clump%2?1:-1
  const sx=side*(.003+rand()*.075),edge=Math.abs(sx)/.078
  const startY=.095-.029*edge*edge
  const length=(.036+.066*rand()+edge**4*(index?.148:.076))*(clump<6?.52:1)
  const flow=(rand()-.5)*.021
  for(let strand=0;strand<12;strand++){
   const off=(rand()-.5)*.012,width=rand()*.00081+.00022,len=length*(.48+.65*rand())
   const shade=.008+rand()**3*.068
   const begin=hair.length/3,depth=rand()*.006
   for(let n=0;n<11;n++){
    const t=n/10,y=startY-len*t
    const x=sx+off+flow*t+side*(.013*sin(t*2.7)+.012*t*edge)+.003*sin(t*6+clump)
    const z=.101+.009*sin(t*3)+depth-.032*(x/.085)**2+.013*sin(5*t+clump)*t
    for(const dir of [-1,1]){
     hair.push(x+dir*width*(1-.98*t),y,z+dir*width*.4)
     hairUV.push(t,dir===1?1:0)
     pigment.push(shade,shade*.75,shade*.6)
    }
    const b=begin+n*2
    if(n<10)hairTris.push(b,b+1,b+2,b+1,b+3,b+2)
   }
  }
 }
 const fringe=new T.Mesh(buffer(hair,hairUV,pigment,hairTris),keep(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:47,specular:0x101112})))
 head.add(fringe)
 return t=>{fringe.rotation.z=.022*t;mesh.morphTargetInfluences[0]=t}
}
