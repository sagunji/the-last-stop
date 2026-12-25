import * as T from 'three'
// Use undeformed coordinates so weathering stays attached to every moving part.
const noise = `
varying vec3 enamelP;
float fleck(vec3 v) {
 v=fract(v*.1031); v+=dot(v,v.zyx+33.33); return fract((v.x+v.y)*v.z);
}
float mottled(vec3 p){
 vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 vec3 a=vec3(1.,0.,0.),b=a.yxz,c=a.yzx;
 return mix(mix(mix(fleck(i),fleck(i+a),f.x),mix(fleck(i+b),fleck(i+b+a),f.x),f.y),
 mix(mix(fleck(i+c),fleck(i+a+c),f.x),mix(fleck(i+b+c),fleck(i+a+b+c),f.x),f.y),f.z);
}
`
const effects = {
  enamel: `
 vec3 p=enamelP;
 float grit=mottled(340.*p), worn=mottled(116.*p);
 float edge=smoothstep(.112,.134,p.z)*.075;
 float chip=smoothstep(.71-edge,.79-edge,grit*.28+worn*.62+.1*mottled(62.*p));
 diffuseColor.rgb*=.83+.24*mottled(p*27.)+.083*grit;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.046,.027)+.06*grit,chip);
 `,
  wool: `
 vec3 p=enamelP;
 float row=p.y*830.;
 float stitches=sin((p.x+p.z*.537)*910.+2.6*abs(sin(row*.5)));
 diffuseColor.rgb*=.87+.21*stitches+.16*cos(row)+.24*mottled(p*180.);
 `,
  steel: `
 diffuseColor.rgb *= .73+.31*mottled(enamelP*4.)+.17*mottled(enamelP*51.);
 `,
  leather: `
 diffuseColor.rgb*=.69+.39*mottled(enamelP*65.)+.14*mottled(enamelP*174.);
 `,
}
export function finish(mat, kind) {
  const m = mat.clone()
  m.customProgramCacheKey = () => kind
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 enamelP;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nenamelP=position;')
    s.fragmentShader =
      noise +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + effects[kind],
      )
  }
  return m
}
export const lit = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b) })
// Wide luminous areas for the curved visor, brass trim and yellow enamel.
export function skyReflections(scene) {
  const w = 256,
    h = 128,
    texels = new Uint16Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w,
        v = (j + 0.5) / h
      const spot = (x, y, r, s) => Math.exp(-(((u - x) / r) ** 2 + ((v - y) / s) ** 2))
      const a = spot(0.63, 0.7, 0.065, 0.12) * 4 + spot(0.31, 0.62, 0.034, 0.108) * 3
      const b = spot(0.9, 0.68, 0.08, 0.095) * 3 + spot(0.16, 0.83, 0.14, 0.065) * 2.8
      const rgb = [
        0.17 + a + 0.55 * b,
        0.085 + v * 0.09 + 0.62 * a + 0.78 * b,
        0.083 + v * 0.16 + 0.35 * a + b,
        1,
      ]
      for (let k = 0; k < 4; k++) texels[4 * (j * w + i) + k] = T.DataUtils.toHalfFloat(rgb[k])
    }
  const t = new T.DataTexture(texels, w, h, T.RGBAFormat, T.HalfFloatType)
  t.mapping = T.EquirectangularReflectionMapping
  t.needsUpdate = true
  scene.environment = t
  scene.environmentIntensity = 0.57
}
