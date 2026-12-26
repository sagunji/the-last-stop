import * as T from 'three'
import { add } from './art.js'
import { skyReflections } from './surface.js'
// Only the shot looking out of the train needs the opposite slope.
export const reverseSlope = 1
export function valley(scene, rnd) {
  skyReflections(scene)
  // The film's three ridges and three stands of firs, widened for the tracking camera.
  // Depth is real: near trees move across the peaks as the player travels.
  scene.fog = new T.Fog(0xc9a9ac, 6, 35)
  const winter = { value: 0 },
    aurora = { value: 0 },
    blizzard = { value: 0 },
    clock = { value: 0 }
  const storm = { value: 0 },
    dusk = { value: 0 },
    layers = []
  const fogDay = scene.fog.color.clone(),
    fogNight = new T.Color(0x645883)
  const sky = add(
    scene,
    new T.Mesh(
      new T.SphereGeometry(85, 42, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { dusk, storm, winter, aurora, blizzard, clock },
        depthWrite: false,
        vertexShader: `varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 ray; uniform float dusk,storm,winter,aurora,blizzard,clock;
   void main(){vec3 d=normalize(ray);
    vec3 c=mix(vec3(1.26,.63,.40),vec3(.29,.365,.56),smoothstep(.006,.27,d.y+.018*sin(12.*d.x)));
    float r=distance(d,normalize(vec3(.41,.133,-1.)));
    c+=vec3(1.,.65,.35)*.54*exp(-4.*r);
    vec3 evening=mix(vec3(.59,.21,.21),vec3(.021,.026,.095),smoothstep(-.09,.26,d.y));
    float moon=distance(d,normalize(vec3(.14,.165,-1.)));
    evening+=vec3(1.,.75,.39)*(.27*exp(-moon*13.)+2.*(1.-smoothstep(.029,.030,moon)));
    c=mix(c,evening,dusk)+vec3(.32,.074,.012)*sin(3.14159*dusk)*exp(-6.*abs(d.y));
    c=mix(c,mix(vec3(.127,.183,.278),vec3(.008,.015,.056),smoothstep(-.05,.29,d.y)),storm*.95);
    if(winter>0.){
      vec2 a=vec2(atan(d.x,-d.z),d.y);
      vec3 polar=mix(vec3(.09,.21,.36),vec3(.009,.016,.069),smoothstep(-.09,.36,a.y));
      float streak=0.17+.073*sin(a.x*6.+clock*.36)+.043*sin(a.x*13.-clock*.22);
      float h=a.y-streak;
      float veil=exp(-abs(h)*11.)*smoothstep(-.043,.005,h)*(.71+.21*sin(137.*a.x+clock)+.08*sin(363.*a.x+clock*3.));
      polar+=aurora*veil*mix(vec3(.01,1.3,.86),vec3(.72,.13,1.1),smoothstep(.0,.15,h));
      polar+=vec3(.95,.84,.61)*(.17*exp(-moon*11.)+1.46*(1.-smoothstep(.029,.030,moon)));
      vec2 cell=a*98.;
      float spark=fract(sin(dot(floor(cell),vec2(37.,93.)))*4737.);
      polar+=vec3(.71,.89,1.)*step(.986,spark)*(1.-smoothstep(.015,.115,length(fract(cell)-.5)));
      polar=mix(polar,mix(vec3(.18,.28,.41),vec3(.027,.064,.149),smoothstep(-.12,.32,a.y+.056*sin(a.x*10.+clock*.5))),blizzard);
      c=mix(c,polar,winter);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
      }),
    ),
  )
  sky.renderOrder = -1
  function layer(z, color, points, night = color) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    const face = add(
      scene,
      new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false, color })),
      0,
      0,
      z,
    )
    // Back slope across the platform for the reverse angle from the train.
    const back = add(scene, face.clone(), 0, 0, -z)
    back.layers.set(reverseSlope)
    back.rotation.y = Math.PI
    back.position.y += z < -15 ? 1.3 : 0.2
    layers.push([face.material.color, new T.Color(color), new T.Color(night)])
    return face
  }
  const { sin, cos } = Math
  for (let k = 0; k < 3; k++) {
    let last = 0,
      pts = [],
      depth = [42, 32, 24][k]
    for (let i = 0; i <= 2740; i++) {
      const x = (i - 600) * 0.103,
        u = x * 0.31 + k * 5
      let y =
        depth *
        (0.122 -
          k * 0.038 +
          0.032 * sin(u + 0.29 * sin(4 * u)) +
          0.017 * cos(u * 2.83) +
          0.007 * cos(7 * u) +
          0.013 * rnd())
      if (i)
        pts.push(
          x - 0.103,
          last,
          0,
          x,
          y,
          0,
          x,
          -18,
          0,
          x,
          -18,
          0,
          x - 0.103,
          -18,
          0,
          x - 0.103,
          last,
          0,
        )
      last = y
    }
    layer(-depth, [0xb99093, 0x766985, 0x4b4b6d][k], pts, [0x855679, 0x543f68, 0x3e3962][k])
  }
  for (let k = 0; k < 3; k++) {
    const pts = [],
      depth = [18, 13, 8.8][k]
    for (let x = -31; x < 206; x += 0.12 + rnd() * 0.395) {
      const top =
        0.45 +
        (0.15 * cos(0.73 * x + k) + 0.21 * sin(0.52 * x) + rnd() * 0.96) * (2.65 - 0.34 * k) -
        k * 0.52
      const height = top + 3.8,
        width = 0.29 + rnd() * 0.62
      pts.push(x - 0.075, -7, 0, x, top, 0, x + 0.09, -7, 0)
      for (let j = 0; j < 30; j++) {
        const u = (j + 1) / 30,
          y = top - u * height
        const reach = width * Math.pow(u, 0.74) * (0.51 + rnd() * 0.65)
        for (let d of [-1, 1]) {
          let w = reach * d * (0.54 + rnd() * 0.58),
            s = Math.abs(w)
          pts.push(
            x,
            y + 0.24,
            0,
            x + w,
            y - 0.97 * s,
            0,
            x + w * 0.47,
            y - 0.63 * s,
            0,
            x,
            y + 0.24,
            0,
            x + 0.61 * w,
            y - 0.74 * s,
            0,
            x,
            y - 0.26,
            0,
          )
        }
      }
    }
    layer(-depth, [0x464666, 0x313654, 0x222740][k], pts, [0x322d51, 0x272642, 0x171c35][k])
  }
  // The bottom drops away behind the rails. Keep the line of sight open to the hills.
  layer(
    -7,
    0x1c2336,
    [-53, -1.77, 0, 212, -1.77, 0, 212, -44, 0, -53, -1.77, 0, 212, -44, 0, -53, -44, 0],
  )
  const rainFog = new T.Color(0x3b5572)
  const frost = new T.Color(0x496e96)
  return (amount, cameraX, rain, snow, northern, t, gale = 0) => {
    blizzard.value = gale
    scene.fog.near = 6 - gale * 1.45
    scene.fog.far = 35 - gale * 21
    aurora.value = northern
    clock.value = t
    sky.position.x = cameraX
    if (dusk.value === amount && storm.value === rain && winter.value === snow) return
    winter.value = snow
    storm.value = rain
    dusk.value = amount
    scene.fog.color.lerpColors(fogDay, fogNight, amount).lerp(rainFog, rain).lerp(frost, snow)
    for (const [color, a, b] of layers)
      color
        .lerpColors(a, b, amount)
        .lerp(rainFog, rain * 0.42)
        .lerp(frost, snow * 0.62)
  }
}
