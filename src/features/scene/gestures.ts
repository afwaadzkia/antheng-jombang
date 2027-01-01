import { type MeshBasicMaterial, Vector3 } from 'three'
import { strideAt } from './gait.ts'

// Sudut kaki dihitung sekali per bingkai, bukan untuk setiap titik pada model.
export function walkingRig() {
  const uniforms = {
    uLeft: { value: new Vector3() }, uRight: {value: new Vector3()},
    uMotion: {value: new Vector3()},
  }
  return {
    uniforms,
    step(distance: number, pace: number) {
      const { left, right, drop, swing, sway } = strideAt(distance, pace)
      uniforms.uLeft.value.set(left.thigh, left.shin, left.foot)
      uniforms.uRight.value.set(right.thigh, right.shin, right.foot)
      uniforms.uMotion.value.set(drop, swing, sway)
    },
  }
}

export const walkingJoints = `
  uniform vec3 uLeft, uRight, uMotion;
  mat2 hinge(float angle) {
    float c = cos(angle), s = sin(angle);
    return mat2(c, -s, s, c);
  }
`

export const walkingPose = `
  float side = sign(position.x);
  float walk = uMotion.y;
  float weight = uMotion.z;
  float arm = smoothstep(.188, .248, abs(position.x)) * smoothstep(.615, .713, position.y);
  float legs = (1.0-smoothstep(.69, .91, position.y))*(1.0-arm);
  if (legs > .0) {
    vec3 joint = side > .0 ? uLeft : uRight;
    vec2 hip = vec2(.86 - uMotion.x, .0);
    vec2 knee = hip + hinge(joint.x) * vec2(-.39, .0);
    vec2 ankle = knee + hinge(joint.y) * vec2(-.39, .0);
    vec2 thigh = hip + hinge(joint.x) * (position.yz - vec2(.86,.0));
    vec2 shin = knee + hinge(joint.y) * (position.yz - vec2(.47,.0));
    vec2 foot = ankle + hinge(joint.z) * (position.yz - vec2(.08,.0));
    vec2 leg = mix(mix(foot, shin, smoothstep(.07,.18,position.y)), thigh, smoothstep(.39,.55,position.y));
    transformed.yz = mix(transformed.yz - vec2(uMotion.x,.0), leg, legs);
  } else transformed.y -= uMotion.x;
  // Bahu dan panggul berputar berlawanan. Satu tangan sudah tertekuk.
  float torso = smoothstep(.08,.84,position.y);
  transformed.x += torso * (.026*weight + .009*sin(t*1.5));
  float twist = (.067-.155*smoothstep(.88,1.34,position.y))*walk*torso;
  transformed.xz = hinge(twist) * transformed.xz;
  if (arm > .0) {
    vec2 joint = vec2(1.365-uMotion.x,.015);
    float swing = -side * walk * (side > .0 ? .18 : .32);
    transformed.yz = mix(transformed.yz, joint + hinge(swing)*(transformed.yz-joint), arm);
  }
`

// Lengan dan cangkir memakai transformasi yang sama agar bibir gelas mengikuti genggaman.
export const sipMotion = `
  attribute float sipOffset;
  float drink(float seconds) {
    if (sipOffset < .0) return .0;
    float p = mod(seconds + sipOffset, 10.8);
    return smoothstep(.55,1.98,p) * (1.0-smoothstep(3.05,4.38,p));
  }
  vec3 grip(vec3 point, float amount, float seconds) {
    float tilt = -.085 - .47*smoothstep(.64,1.0,amount);
    float c = cos(tilt), s = sin(tilt);
    point.yz = mat2(c,s,-s,c) * point.yz;
    vec3 center = mix(vec3(.242,.924,.337), vec3(.016,1.078,.207), amount);
    center.y += .034*sin(3.14159*amount) + (1.0-amount)*.006*sin(1.57*seconds);
    center.z += .036*sin(3.14159*amount);
    return point + center;
  }
`

export function holdCoffee(material: MeshBasicMaterial, clock: {value: number}) {
  material.customProgramCacheKey = () => 'antheng-drink'
  material.onBeforeCompile = shader => {
    shader.uniforms.uSeconds = clock
    shader.vertexShader = 'uniform float uSeconds;\n' + sipMotion + shader.vertexShader.replace(
      '#include <begin_vertex>', `
        vec3 transformed = grip(position - vec3(.0,.062,.0), drink(uSeconds), uSeconds);
      `,
    )
  }
}

// Satu transformasi untuk ponsel dan tangan. Komponen pertama adalah jumlah
// tangan yang memegang ponsel, komponen kedua adalah fase gerakan per meja.
export const phoneMotion = `
  attribute vec2 interaction;
  float swipe(float time) {
    float beat = mod(time, 3.9);
    return smoothstep(.35,.76,beat) * (1.0-smoothstep(.83,1.22,beat));
  }
  vec3 phoneGrip(vec3 local, float time) {
    bool both = interaction.x > 1.5;
    float raise = smoothstep(.08, .92, sin(.94*time));
    float tilt = (both ? .48 : .26) - .11*raise;
    float c = cos(tilt), s = sin(tilt);
    local.yz = mat2(c,s,-s,c) * local.yz;
    vec3 center = both ? vec3(.0,.939,.444) : vec3(.108,.986,.369);
    center.y += .032*raise + .005*sin(time*2.4);
    center.z -= .016*raise;
    center.x += .013*sin(time*1.2);
    return local + center;
  }
`

export function holdPhone(material: MeshBasicMaterial, clock: {value: number}) {
  material.customProgramCacheKey = () => 'antheng-handset'
  material.onBeforeCompile = shader => {
    shader.uniforms.uSeconds = clock
    shader.vertexShader = 'uniform float uSeconds;\n' + phoneMotion + shader.vertexShader.replace(
      '#include <begin_vertex>', `
        float time = uSeconds + interaction.y;
        vec3 screen = position;
        if (screen.z < .0 && abs(screen.y) < .045) screen.y += .007*swipe(time);
        vec3 transformed = phoneGrip(screen, time);
      `,
    )
  }
}
