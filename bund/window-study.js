// Illustrative joinery, not measured elevations. One indexed rectangle per
// opening. Plinths, trim and all window families share the same material.
import { interiorShader } from '../src/pudong-night.js'

export function westGlazing(mat,night){
  if(!night)return
  mat.customProgramCacheKey=()=> 'bund-bays-4'
  mat.onBeforeCompile=s=>{
    s.uniforms.uWestNight=night
    // Decode the per-building style before interpolation; floor(2*n+0)
    // on an interpolated attribute would occasionally pick the wrong style.
    const vary='varying vec4 vFrame; varying vec3 vOpening; varying vec2 vJoinery;\n'
    s.vertexShader='attribute vec2 bay; '+vary+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vOpening=(modelMatrix*vec4(transformed,1.)).xyz;
      float houseCode=floor(bay.y*.5);
      // Zero is reserved for independent high-rise materials (plain circuit).
      vec2 tangent=vec2(normal.z,-normal.x);
      vJoinery=vec2(houseCode-1.,dot(position.xz,tangent));
      vFrame=vec4(uv,bay.x,bay.y-2.*houseCode);
    `)
    s.fragmentShader=interiorShader+'\nuniform float uWestNight; '+vary+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 facePx=max(fwidth(vFrame.xy),vec2(.001));
      float coursePx=fwidth(vJoinery.y);
      if(vFrame.z>.5){
        vec2 uv=vFrame.xy;
        vec2 px=facePx;
        float footprint=max(px.x,px.y);
        float detail=1.-smoothstep(.16,.58,footprint);
        float chamber=vFrame.w; // suites share a lighting circuit across windows
        float office=step(1.5,vFrame.z);
        float shop=step(2.5,vFrame.z);
        float dwelling=step(15.5,vJoinery.x);
        float style=mod(floor(vJoinery.x+.5),16.);
        vec3 n=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
        vec3 ray=normalize(cameraPosition-vOpening);
        vec2 edge=min(uv,1.-uv);
        float border=min(edge.x,edge.y);
        float jamb=1.-smoothstep(.029,.046+px.x,border);
        float bar=slotPulse(uv.x-.5,.015,px.x*.45);
        float rail=slotPulse(uv.y-mix(.72,.8,office),.018,px.y*.45);
        vec3 room=vec3(.61);
        if(footprint<.38){
          room=behindGlass(uv,ray,n,1.-office,chamber,footprint);
          room=mix(room,vec3(.61),smoothstep(.14,.38,footprint));
        }
        vec3 reflection=reflect(-ray,n);
        float horizon=smoothstep(-.13,.42,reflection.y);
        vec3 tint=mix(vec3(1.,.61,.30),vec3(.95,.864,.67),office*(1.-shop));
        float occupancy=mix(.067,.51,smoothstep(.55,.72,chamber));
        vec3 window=outgoingLight*.57+vec3(.083,.111,.142)*horizon*(1.-uWestNight);
        window+=room*(tint*(.83*occupancy+.27*shop)*uWestNight+vec3(.037,.031,.027)*(1.-uWestNight));
        window*=.71+.29*smoothstep(.0,.115,border);
        vec3 frame=mix(vec3(.13,.10,.069),vec3(.18,.172,.15),office)*(1.-.90*uWestNight);
        if(vJoinery.x>-.5 && footprint<.17){
          float nearMix=1.-smoothstep(.045,.17,footprint);
          float day=1.-uWestNight;
          vec3 joinery=mix(vec3(.069,.052,.043),vec3(.107,.16,.142),step(8.,style));
          joinery=mix(joinery,vec3(.31,.28,.215),dwelling*step(4.,mod(style,8.)));
          joinery=mix(joinery,mix(vec3(.054,.067,.071),vec3(.24,.22,.182),step(9.,style)),office);
          float side=slotPulse(edge.x-.245,.009,.5*px.x);
          float extra=0.;
          vec3 glass=window;
          if(shop>.5){
            // Paired doors, narrow sidelights, bronze kicks and brass pulls.
            extra=max(side,step(uv.y,.095));
            float pull=slotPulse(edge.x-.458,.008,.5*px.x)*(1.-smoothstep(.086,.09+px.y,abs(uv.y-.41)));
            glass=mix(glass,vec3(.46,.34,.18)*(.24+.76*day),pull);
            glass+=vec3(.04,.032,.02)*slotPulse(uv.y-.51,.009,.5*px.y);
            glass*=.59+.41*smoothstep(.0,.21,1.-uv.y);
          }else{
            // Venetian blinds sit behind the glass and vary per suite.
            float tenant=fract(chamber*7.13+.31);
            float drop=mix(.20,.78,tenant);
            float shade=smoothstep(drop-px.y,drop+px.y,uv.y)*step(.47,tenant);
            float slat=slotPulse(fract(uv.y*29.)-.5,.102,px.y*14.5);
            vec3 linen=mix(vec3(.24,.212,.171),vec3(.166,.177,.17),office);
            glass=mix(glass,linen*(.74-.34*slat)*(day+.47*uWestNight*occupancy),shade*.69);
            if(office>.5){
              extra=max(side*step(6.,style),slotPulse(uv.y-.13,.012,.5*px.y));
            }else{
              // Fanlights over timber casements; a second rail for older bays.
              extra=max(side*smoothstep(.70,.74,uv.y),slotPulse(uv.y-.39,.009,.5*px.y)*step(6.,style));
              float drape=(1.-smoothstep(.043,.095,edge.x-.065*uv.y))*dwelling;
              glass=mix(glass,vec3(.28,.232,.195)*(day+.35*uWestNight),.52*drape);
            }
          }
          // Recess shadow at the head, lit lower bevel and a stepped stone sill.
          glass*=.51+.49*smoothstep(.032,.15,min(edge.x,1.-uv.y));
          joinery*=.65+.35*smoothstep(.01,.036,border);
          joinery+=vec3(.16,.13,.094)*slotPulse(uv.y-.035,.006,.5*px.y);
          frame=mix(frame,joinery*(1.-.90*uWestNight),nearMix);
          window=mix(window,glass,nearMix);
          bar=max(bar,nearMix*extra);
        }
        outgoingLight=mix(window,frame,detail*max(max(bar,rail),jamb));
      }else if(vJoinery.x>-.5 && facePx.y<.38){
        // Course joints follow world metres, not UVs stretched across a block.
        float joint=slotPulse(fract(vJoinery.y)-.5,.012,.5*coursePx);
        float bevel=smoothstep(.79,.97,vFrame.y)-.94*(1.-smoothstep(.01,.22,vFrame.y));
        outgoingLight*=1.+(.23*bevel-.18*joint)*(1.-smoothstep(.13,.38,facePx.y));
      }
      #include <opaque_fragment>
    `)
  }
}
