import * as THREE from 'three';
import {Character, LOOKS, SHAPES, LOOK_LIGHT, setFaceLight, withCardTree} from './local/kit.mjs';
import {poseAngles, styxExpression, viewFor} from './styx-motion.mjs';

import {registerCharacter} from './cast-registry.mjs';

export const defineStyxCharacter = (id, design) => registerCharacter(LOOKS,SHAPES,id,design);

const cast = new WeakMap();
const WORLD_UP = new THREE.Vector3(0, 1, 0);
const SKELETAL_ONLY_LAYER = 30;

function registry(scene) {
  if (!cast.has(scene)) cast.set(scene, new Set());
  return cast.get(scene);
}

function record(scene, options) {
  const slot = new THREE.Group();
  slot.name = 'Styx character';
  scene.add(slot);
  const actor = {slot, cache: {groups: [], meshes: []}, ...options};
  registry(scene).add(actor);
  return actor;
}

function stableActorSeed(idOrWho) {
  const str = String(idOrWho || 'man');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 100;
}

export function createStyxActor(scene, person) {
  if (!Object.hasOwn(LOOKS,person.who)) throw new Error('Unknown Styx character: '+person.who);
  const initSeed = person.seed ?? stableActorSeed(person.id ?? person.who);
  const actor = record(scene,{person, _seed: initSeed});
  return {
    state: person,
    get object() { return actor.slot; },
    get lastPose() { return actor._lastPose; },
    getAnchor(name,target=new THREE.Vector3()) {
      const anchor=actor.slot.getObjectByName(name);
      if (!anchor) throw new Error('Styx anchor unavailable: '+name);
      return anchor.getWorldPosition(target);
    },
    dispose() { actor.slot.removeFromParent(); registry(scene).delete(actor); },
  };
}

function castLook(opts) {
  if (Object.hasOwn(LOOKS,opts.styxWho)) return opts.styxWho;
  if (opts.details?.includes('polo')) return 'mechanic';
  if (opts.details?.includes('hoodie')) return 'youngman';
  if (opts.hat === 'nonla') return opts.moust ? 'magee' : 'rancher';
  if (opts.moust) return 'banker';
  if (opts.glasses) return 'goldman';
  if (opts.hat === 'cap') return 'paperboy';
  if (opts.details?.includes('tie')) return 'preacher';
  return 'man';
}

function hideMesh(object) {
  if (object.isMesh) {
    for(let parent=object;parent;parent=parent.parent) if(parent.userData.styxProp) return;
    object.visible=false;
    object.layers.set(SKELETAL_ONLY_LAYER);
    object.castShadow = false;
  }
}

export function bindStyxVisual(scene, legacy) {
  legacy.root.traverse(hideMesh);
  for (const item of legacy.dyn) item.mesh?.traverse(hideMesh);
  record(scene,{legacy,person:{who:castLook(legacy.opts),p:[0,0,0]}});
  return legacy;
}

function projectBones(legacy, pose, {view,dir,yaw,S}) {
  const right = new THREE.Vector3(Math.cos(yaw)*dir, 0, -Math.sin(yaw)*dir);
  const coord = name => {
    const bone = legacy.bone(name);
    if (!bone) return null;
    const p = bone.getWorldPosition(new THREE.Vector3());
    return [p.dot(right),p.dot(WORLD_UP)];
  };
  const hips = coord('Hips'), neck = coord('Neck');
  if (hips && neck) {
    const lean = Math.atan2(neck[0]-hips[0],neck[1]-hips[1]);
    pose.lean = Math.max(-1.35,Math.min(1.35,lean));
    pose.tilt = 0;
  }
  pose.hd = THREE.MathUtils.clamp(-legacy.head.rotation.z, -.55,.55);
  pose.turn = THREE.MathUtils.clamp(legacy.head.rotation.y, -.85,.85);
  const leftScreenSign = view === 'side' ? 1 : -1;
  for (const [side, suffix, sign] of [['Left','L',leftScreenSign],['Right','R',1]]) {
    const upper=coord(side+'Arm'), elbow=coord(side+'ForeArm'), hand=coord(side+'Hand');
    if (upper && elbow && hand) {
      const [a,b]=poseAngles(upper,elbow,hand,sign);
      pose['a'+suffix]=[a+pose.lean*sign,b,0];
      const distance=Math.hypot(hand[0]-upper[0],hand[1]-upper[1]);
      pose['st'+suffix]=Math.min(1.13,Math.max(.75,distance/(.415*S)));
      pose['h'+suffix]=Math.abs(a) > 1.1 ? 'open' : 'fist';
    }
    const thigh=coord(side+'UpLeg'), knee=coord(side+'Leg'), ankle=coord(side+'Foot');
    if (thigh && knee && ankle) {
      const [a,b]=poseAngles(thigh,knee,ankle,sign);
      pose['l'+suffix]=[a,b,0,0];
    }
  }
}

export function updateStyxCharacters(scene, camera, seconds, tod='day', mood=0) {
  const actors=cast.get(scene);
  if (!actors?.size) return;
  camera.layers.enable(3);
  setFaceLight(tod,mood,new THREE.Vector3(...LOOK_LIGHT[tod].sunOff));
  const frame=Math.round(seconds*30), cameraPosition=camera.getWorldPosition(new THREE.Vector3());
  const diagnostics = new URLSearchParams(globalThis.location?.search).has("styxdebug") ? [] : null;
  for (const actor of actors) {
    let scale=1, overridePose;
    const {legacy, person, slot, cache}=actor;
    if (legacy) {
      legacy.root.traverse(hideMesh);
      slot.visible=legacy.root.visible;
      if (!slot.visible) continue;
      legacy.root.updateMatrixWorld(true);
      const position=legacy.root.getWorldPosition(new THREE.Vector3());
      const rootScale=legacy.root.getWorldScale(new THREE.Vector3());
      const facing=legacy.root.getWorldDirection(new THREE.Vector3());
      person.p=position.toArray();
      const cameraYaw=Math.atan2(cameraPosition.x-position.x,cameraPosition.z-position.z);
      Object.assign(person,viewFor(Math.atan2(facing.x,facing.z),cameraYaw));
      person.expr=styxExpression(legacy.styxMood ?? legacy.faceMesh?.material.map?.userData?.styxMood);
      person.act='idle';
      scale=rootScale.x*1.21;
      overridePose=(pose, view)=>projectBones(legacy,pose,view);
    }
    if (!slot.parent) scene.add(slot);
    let poseSnapshot;
    const poseInput=(pose,view)=>{
      overridePose?.(pose,view);
      actor._lastPose = { aL: [...pose.aL], aR: [...pose.aR] };
      if (diagnostics) poseSnapshot={view,pose};
    };
    // Automatic 8-frame ease blend whenever actor.state.act changes (zero caller boilerplate!)
    const curAct = person.act ?? 'idle';
    if (!actor._actTrack) {
      actor._actTrack = { act: curAct, prevAct: curAct, prevExpr: person.expr ?? 'neutral', changeFrame: frame - 100 };
    } else if (actor._actTrack.act !== curAct) {
      actor._actTrack.prevAct = actor._actTrack.act;
      actor._actTrack.prevExpr = person.expr ?? actor._actTrack.prevExpr;
      actor._actTrack.act = curAct;
      actor._actTrack.changeFrame = frame;
    }
    const elapsed = Math.max(0, frame - actor._actTrack.changeFrame);
    const blendFrames = 8;
    const personWithBlend = elapsed < blendFrames && actor._actTrack.prevAct !== curAct && !person.from
      ? { ...person, from: { act: actor._actTrack.prevAct, expr: actor._actTrack.prevExpr }, k: elapsed / blendFrames, lf: elapsed }
      : { ...person, lf: person.lf ?? elapsed };

    // Author-first velocity with 6-8 frame low-pass filter, hysteresis (>0.5 enter side, <0.3 leave),
    // <0.05 deadband, 12-frame minimum hold (unless scriptedTurn), and 7-frame turn blend!
    let rawVel = actor.velocity || (Array.isArray(person.walkVel) ? { x: person.walkVel[0], z: person.walkVel[2] } : null);
    if (!rawVel && Array.isArray(person.p)) {
      if (actor._prevPos && actor._prevSec !== undefined) {
        const dt = seconds - actor._prevSec;
        if (dt > 1e-4 && dt < 0.5) {
          rawVel = { x: (person.p[0] - actor._prevPos[0]) / dt, z: (person.p[2] - actor._prevPos[2]) / dt };
        } else if (Math.abs(dt) <= 1e-4 && actor._lpVel) {
          rawVel = actor._lpVel;
        }
      }
      actor._prevPos = [...person.p];
      actor._prevSec = seconds;
    }
    if (!actor._lpVel) actor._lpVel = rawVel ? { x: rawVel.x, z: rawVel.z } : { x: 0, z: 0 };
    else if (rawVel) {
      const alpha = 0.25; // ~7-frame low-pass filter
      actor._lpVel.x += (rawVel.x - actor._lpVel.x) * alpha;
      actor._lpVel.z += (rawVel.z - actor._lpVel.z) * alpha;
    }

    // Hysteresis view & facing state machine (12-frame min hold, 7-frame turn blend)
    if (!actor._viewTrack) {
      actor._viewTrack = {
        view: (person.view && person.view !== 'auto') ? person.view : 'front',
        dir: person.dir ?? 1,
        lastViewChangeF: frame - 100,
        lastDirChangeF: frame - 100,
      };
    }
    const vt = actor._viewTrack;
    const yawCam = Array.isArray(person.p) ? Math.atan2(cameraPosition.x - person.p[0], cameraPosition.z - person.p[2]) : 0;
    const latVx = actor._lpVel.x * Math.cos(yawCam) - actor._lpVel.z * Math.sin(yawCam);
    const fwdVz = actor._lpVel.x * Math.sin(yawCam) + actor._lpVel.z * Math.cos(yawCam);
    const speed = Math.hypot(actor._lpVel.x, actor._lpVel.z);

    if ((!person.view || person.view === 'auto') && speed >= 0.05) {
      const canToggleView = person.scriptedTurn || Math.abs(frame - vt.lastViewChangeF) >= 12;
      let desiredView = vt.view;
      if (vt.view !== 'side' && Math.abs(latVx) > 0.5) desiredView = 'side';
      else if (vt.view === 'side' && Math.abs(latVx) < 0.3) desiredView = fwdVz >= 0 ? 'front' : 'back';
      if (desiredView !== vt.view && canToggleView) {
        vt.view = desiredView;
        vt.lastViewChangeF = frame;
      }
      const canFlipDir = person.scriptedTurn || Math.abs(frame - vt.lastDirChangeF) >= 12;
      if (Math.abs(latVx) > 0.15) {
        const desiredDir = latVx >= 0 ? 1 : -1;
        if (desiredDir !== vt.dir && canFlipDir) {
          vt.dir = desiredDir;
          vt.lastDirChangeF = frame;
        }
      }
    } else if (person.view && person.view !== 'auto') {
      vt.view = person.view;
    }
    if (person.dir !== undefined && (person.scriptedTurn || Math.abs(frame - vt.lastDirChangeF) >= 12)) {
      if (person.dir !== vt.dir) { vt.dir = person.dir; vt.lastDirChangeF = frame; }
    }

    // Distance-driven walk phase (phase += distance / stepLen, stepLen = 0.90 * legLen)
    // + 8-frame start/stop acceleration ramp (within 6-10 frame spec)
    const isWalkAct = curAct === 'walk' || curAct === 'tiredWalk' || curAct === 'pull' || curAct === 'push';
    const actorScale = (LOOKS[person.who]?.scale ?? 1) * scale;
    const stepLenWorld = 0.36 * 0.90 * actorScale; // 0.90 x leg length (SK.T + SK.S = 0.36)
    if (!actor._walkTrack) {
      actor._walkTrack = {
        phase: 0,
        ramp: isWalkAct ? 0 : 0,
        lastP: Array.isArray(person.p) ? [...person.p] : [0, 0, 0],
        lastSec: seconds,
      };
    }
    const wt = actor._walkTrack;
    const dtW = seconds - wt.lastSec;
    if (dtW > 1e-6 && dtW < 0.5) {
      const curP = Array.isArray(person.p) ? person.p : wt.lastP;
      const dxW = curP[0] - wt.lastP[0];
      const dzW = curP[2] - wt.lastP[2];
      const dsHoriz = Math.hypot(dxW, dzW);
      const dsSide = Math.abs(dxW * Math.cos(yawCam) - dzW * Math.sin(yawCam));
      const resolvedViewNow = (person.view && person.view !== 'auto') ? person.view : vt.view;
      const ds = (resolvedViewNow === 'side' && dsSide > 1e-6) ? dsSide : dsHoriz;
      if (isWalkAct) {
        wt.ramp = Math.min(1, wt.ramp + (dtW * 30) / 8); // 8-frame start acceleration
        if (ds > 1e-6) {
          wt.phase += ds / Math.max(0.05, stepLenWorld);
        } else {
          const nomSpeed = Math.hypot(actor._lpVel.x, actor._lpVel.z) || (1.8 * stepLenWorld);
          wt.phase += (nomSpeed * dtW * Math.max(0.25, wt.ramp)) / Math.max(0.05, stepLenWorld);
        }
      } else {
        wt.ramp = Math.max(0, wt.ramp - (dtW * 30) / 8); // 8-frame stop settle
        if (ds > 1e-6 && wt.ramp > 0.01) {
          wt.phase += ds / Math.max(0.05, stepLenWorld);
        }
      }
      wt.lastP = [...curP];
      wt.lastSec = seconds;
    } else if (dtW < -1e-6 || dtW >= 0.5) {
      wt.lastP = Array.isArray(person.p) ? [...person.p] : wt.lastP;
      wt.lastSec = seconds;
    }

    // Smooth 7-frame turn blend after a view/dir transition
    const turnElapsed = Math.max(0, frame - Math.max(vt.lastViewChangeF, vt.lastDirChangeF));
    const turnBlend = turnElapsed < 7 ? (turnElapsed / 7) : 1;
    const resolvedPerson = {
      ...personWithBlend,
      seed: person.seed ?? actor._seed,
      view: (person.view && person.view !== 'auto') ? person.view : vt.view,
      dir: vt.dir,
      turnBlend,
      walkPhase: wt.phase,
      walkRamp: wt.ramp,
    };

    const visual=withCardTree(cache,()=>Character({c:resolvedPerson,f:frame,cam:cameraPosition,vel:actor._lpVel,overridePose:poseInput,scale}));
    if (diagnostics) diagnostics.push({who:person.who,p:person.p,meshes:cache.meshes.length,inView:slot.visible,pose:poseSnapshot});
    if (visual.parent!==slot) {
      slot.clear();
      slot.add(visual);
    }
  }
  if (diagnostics) console.info("Styx cast",JSON.stringify(diagnostics));
}
