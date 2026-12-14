import * as T from 'three'

// The city GLB stores each open-bottom fixture as four flat-shaded sides
// followed by its lid. Ink D6D5CA also appears on roofs: scope to road batches.
function fixtures(model) {
  const result=[]
  for (const node of model.children) {
    if (!/road[ _]striping/i.test(node.name)) continue
    node.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.material.name.endsWith('D6D5CA'))return
      const p=mesh.geometry.attributes.position
      const point=i=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      for(let i=0;i<p.count;i+=20) {
        const start=point(i), end=point(i+5), axis=end.clone().sub(point(i+1))
        result.push({center:start.lerp(end,.5),angle:Math.atan2(-axis.z,axis.x)})
      }
    })
  }
  return result
}

export function createStreetLamps(scene,model) {
  const heads=fixtures(model)
  const group=new T.Group()
  group.name='Street lamps'
  scene.add(group)
  const level={value:0}
  // Add light to the road, not the sky. A depth-tested billboard around each
  // lens provides a distance-scaled glow without a point light per fixture.
  function spill(billboard){
    return new T.ShaderMaterial({
      uniforms:{level},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        varying vec2 vUv;
        varying float attenuation;
        void main(){
          vUv=uv*2.-1.;
          vec4 eye=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
          float d=length(eye.xyz);
          attenuation=1.-smoothstep(320.,2300.,d);
          ${billboard ? `
            // Move the glow just in front of its fixture; keep depth testing.
            eye.xyz-=normalize(eye.xyz)*.35;
            eye.xy+=position.xy*(3.6+min(21.,d*.023));` :
            `eye=modelViewMatrix*instanceMatrix*vec4(position,1.);`}
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`
        uniform float level;
        varying vec2 vUv;
        varying float attenuation;
        void main(){
          float r=dot(vUv,vUv);
          float strength=${billboard?'exp(-8.*r)*.23+exp(-86.*r)*.72':'pow(max(0.,1.-r),3.)*.17'};
          gl_FragColor=vec4(vec3(1.,.72,.38),strength*level*attenuation);
        }`
    })
  }
  const lens=new T.MeshBasicMaterial({color:0xffe4bc})
  function batch(name,geometry,material,set){
    const mesh=new T.InstancedMesh(geometry,material,heads.length)
    mesh.name=name
    const tr=new T.Object3D()
    heads.forEach(({center,angle},i)=>{
      tr.position.copy(center)
      tr.rotation.set(0,angle,0)
      set(tr)
      tr.updateMatrix()
      mesh.setMatrixAt(i,tr.matrix)
    })
    group.add(mesh)
  }
  batch('Opal diffuser',new T.BoxGeometry(.66,.055,.37),lens,o=>{o.position.y-=.024})
  batch('Amber corona',new T.PlaneGeometry(),spill(true),o=>{o.position.y-=.04})
  batch('Road spill',new T.PlaneGeometry(),spill(false),o=>{
    const size=o.position.y
    o.position.y=.252
    o.rotateX(-Math.PI/2)
    o.scale.set(size*1.35,size*1.93,1)
  })
  group.visible=false
  return {group,count:heads.length,update(night) {
    group.visible=night>.001
    level.value=night
    lens.color.set(0xffe4bc).multiplyScalar(.08+4.6*night)
  }}
}
