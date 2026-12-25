import * as T from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
// A reduced-resolution glow pass, then one full-size pass for focus and print colour.
export function film(renderer, camera) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const options = { type: hdr ? T.HalfFloatType : T.UnsignedByteType }
  const picture = new T.WebGLRenderTarget(1, 1, {
    ...options,
    depthTexture: new T.DepthTexture(1, 1),
    samples: Math.min(renderer.capabilities.maxSamples, 2),
  })
  const glow = new T.WebGLRenderTarget(1, 1, { ...options, depthBuffer: false })
  const uniforms = {
    frameTex: { value: picture.texture },
    depthTex: { value: picture.depthTexture },
    bloomTex: { value: null },
    px: { value: new T.Vector2() },
    range: { value: new T.Vector2(camera.near, camera.far) },
    focus: { value: 4 },
    aperture: { value: 0.8 },
  }
  function pass(code) {
    return new FullScreenQuad(
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        uniforms,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader:
          `
        varying vec2 v;
        uniform sampler2D frameTex,depthTex,bloomTex;
        uniform vec2 px,range;
        uniform float focus,aperture;
        float zAt(vec2 s){float d=texture2D(depthTex,s).x;return range.x*range.y/(range.y-d*(range.y-range.x));}
        ` + code,
      }),
    )
  }
  const soft = pass(`
    void main(){
     vec3 b=vec3(0.);
     for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
      vec2 offset=vec2(float(i),float(j));
      vec3 col=texture2D(frameTex,v+px*3.*offset).rgb;
      b+=max(col-vec3(.68),0.)*exp(-.36*dot(offset,offset));
     }
     gl_FragColor=vec4(b*.124,1.);
    }`)
  const finish = pass(`
    void main(){
     float z=zAt(v);
     vec3 c=texture2D(frameTex,v).rgb;
     float blur=aperture*smoothstep(.9,8.,z-focus)*.0038;
     if(blur>.00006){
      vec2 p=vec2(blur*px.x/px.y,0.);
      float w=1.;
      for(int i=0;i<12;i++){
       p=mat2(-.73737,.67549,-.67549,-.73737)*p;
       vec2 uv=v+p*sqrt((float(i)+1.)/12.);
       float weight=smoothstep(.14,.9,zAt(uv)-focus);
       c+=texture2D(frameTex,uv).rgb*weight;w+=weight;
      }
      c/=w;
     }
     vec3 bloom=texture2D(bloomTex,v).rgb*.21;
     for(int j=0;j<8;j++){
       float theta=.785398*float(j);
       bloom+=texture2D(bloomTex,v+px*14.*vec2(cos(theta),sin(theta))).rgb*.012;
     }
     vec2 u=v*2.-1.;
     c*=1.-.073*u.x*u.x-.044*u.y*u.y-.064*u.x*u.x*u.y*u.y;
     c+=bloom*vec3(1.,.81,.64);
     // Gentle shoulder on lanterns, enough latitude to keep detail in Pip's paint.
     c=min(c,vec3(.63))+.41*(1.-exp(-max(vec3(0.),c-.63)*2.44));
     c=c*vec3(1.04,1.,1.01)+vec3(.003,.0025,.006);
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     gl_FragColor.rgb+=(grain-.5)*.014;
    }`)
  const size = new T.Vector2()
  return (scene, distance, aperture) => {
    renderer.getDrawingBufferSize(size)
    if (size.x !== picture.width || size.y !== picture.height) {
      picture.setSize(size.x, size.y)
      glow.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4))
      uniforms.px.value.set(1 / size.x, 1 / size.y)
    }
    uniforms.focus.value = distance
    uniforms.aperture.value = aperture
    renderer.setRenderTarget(picture)
    renderer.render(scene, camera)
    uniforms.bloomTex.value = null
    renderer.setRenderTarget(glow)
    soft.render(renderer)
    uniforms.bloomTex.value = glow.texture
    renderer.setRenderTarget(null)
    finish.render(renderer)
  }
}
