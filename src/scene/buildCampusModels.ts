import * as THREE from 'three';
import type { CampusLocation } from '../types/campus';
import type { CampusTextureSet } from './campusTextures';

export interface AnimatedParts {
  anemometer?: THREE.Object3D;
  fountainRings: THREE.Object3D[];
  windowMaterials: THREE.MeshStandardMaterial[];
}

function makeWallMaterial(
  loc: CampusLocation,
  tex: CampusTextureSet,
  windowMats: THREE.MeshStandardMaterial[]
): THREE.MeshStandardMaterial {
  const map =
    loc.wallTone === 'brick'
      ? tex.brick
      : loc.wallTone === 'modern-white'
        ? tex.modernWhite
        : loc.wallTone === 'slate-glass'
          ? tex.slateGlass
          : loc.wallTone === 'terracotta'
            ? tex.terracotta
            : tex.travertine;

  const isGlass = loc.wallTone === 'slate-glass';
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: isGlass ? 0.2 : 0.78,
    metalness: isGlass ? 0.45 : 0.04,
    emissive: new THREE.Color('#ffbe6b'),
    emissiveIntensity: 0,
  });
  windowMats.push(mat);
  return mat;
}

function castAndReceive(mesh: THREE.Mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addPlinth(
  group: THREE.Group,
  w: number,
  d: number,
  mat: THREE.Material,
  h = 0.45
) {
  const plinth = castAndReceive(
    new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, h, d + 1.4), mat)
  );
  plinth.position.y = h / 2;
  group.add(plinth);
}

/**
 * Builds composite multi-part 3D architectural models faithfully matching
 * the official Hakim Sabzevari University map blueprints and real facade photos.
 */
export function buildCampusBuilding(
  loc: CampusLocation,
  tex: CampusTextureSet,
  shared: {
    plinthMat: THREE.MeshStandardMaterial;
    trimMat: THREE.MeshStandardMaterial;
    darkMetalMat: THREE.MeshStandardMaterial;
    goldMat: THREE.MeshStandardMaterial;
    waterMat: THREE.MeshPhysicalMaterial;
    glassMat: THREE.MeshPhysicalMaterial;
    turfMat: THREE.MeshStandardMaterial;
    asphaltMat: THREE.MeshStandardMaterial;
    trackMat: THREE.MeshStandardMaterial;
  },
  anim: AnimatedParts
): THREE.Group {
  const group = new THREE.Group();
  group.name = loc.id;
  group.userData.locationId = loc.id;
  group.position.set(loc.pos3d.x, 0, loc.pos3d.z);
  group.rotation.y = loc.pos3d.rotation ?? 0;

  const { w, d, h } = loc.footprint;
  const wallMat = makeWallMaterial(loc, tex, anim.windowMaterials);
  const roofMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(loc.roofColor),
    roughness: 0.65,
    metalness: 0.14,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(loc.accentColor),
    roughness: 0.48,
    metalness: 0.22,
  });
  const travStoneMat = new THREE.MeshStandardMaterial({
    color: '#e6d8bd',
    roughness: 0.85,
    metalness: 0.02,
  });
  const brickWarmMat = new THREE.MeshStandardMaterial({
    color: '#c9885b',
    roughness: 0.84,
    metalness: 0.03,
  });
  const domeTileMat = new THREE.MeshStandardMaterial({
    map: tex.turquoiseTile,
    roughness: 0.25,
    metalness: 0.15,
  });

  switch (loc.archetype) {
    case 'east-gate': {
      // Exact iconic terracotta-brick square monumental gate from the official photo (Sabzevar–Tabas Rd)
      addPlinth(group, w, d, shared.plinthMat, 0.35);
      // Left & right massive brick piers
      for (const side of [-1, 1]) {
        const pier = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.2), brickWarmMat)
        );
        pier.position.set(side * 4.2, h / 2 + 0.35, 0);
        group.add(pier);
      }
      // Massive square brick crown lintel spanning piers
      const lintel = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.4, 3.4), brickWarmMat)
      );
      lintel.position.set(0, h - 1.35, 0);
      group.add(lintel);
      // Turquoise frieze nameplate plaque
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 1.3, 3.6),
        domeTileMat
      );
      plaque.position.set(0, h - 1.3, 0);
      group.add(plaque);
      // Adjacent brick security wing (matches real photo right side)
      const secWing = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.8, 3.6), brickWarmMat)
      );
      secWing.position.set(8.2, 2.75, 0);
      group.add(secWing);
      // Central glass guard kiosk
      const kiosk = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 2.6, 2.2),
        shared.glassMat
      );
      kiosk.position.set(0, 1.65, 0);
      group.add(kiosk);
      // Foreground white rose garden bed (matches official photo)
      const flowerBed = new THREE.Mesh(
        new THREE.BoxGeometry(14, 0.4, 2.0),
        shared.turfMat
      );
      flowerBed.position.set(0, 0.25, 3.4);
      group.add(flowerBed);
      break;
    }

    case 'gate': {
      addPlinth(group, w, d, shared.plinthMat, 0.35);
      for (const side of [-1, 1]) {
        const pier = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(2.4, h, 2.4), brickWarmMat)
        );
        pier.position.set(side * 3.8, h / 2 + 0.35, 0);
        group.add(pier);
      }
      const beam = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.0, 2.6), travStoneMat)
      );
      beam.position.set(0, h - 0.65, 0);
      group.add(beam);
      break;
    }

    case 'admin-tower': {
      // Exact neoclassical symmetrical U-shaped travertine building from the official photo!
      addPlinth(group, w + 4, d + 6, shared.plinthMat, 0.65);
      // Central recessed facade
      const center = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, h * 0.78, d * 0.75), wallMat)
      );
      center.position.set(0, h * 0.39 + 0.65, -0.8);
      group.add(center);
      // Projecting left & right symmetrical end wings
      for (const side of [-1, 1]) {
        const wing = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.88, d), wallMat)
        );
        wing.position.set(side * (w * 0.4), h * 0.44 + 0.65, 0.4);
        group.add(wing);
        const cap = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(w * 0.23, 0.7, d + 0.3), travStoneMat)
        );
        cap.position.set(side * (w * 0.4), h * 0.88 + 0.95, 0.4);
        group.add(cap);
      }
      // Tall vertical neoclassical colonnade pilasters along front
      for (let i = -3; i <= 3; i++) {
        const pil = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(0.65, h * 0.78, 0.9), travStoneMat)
        );
        pil.position.set(i * 1.9, h * 0.39 + 0.65, d * 0.36);
        group.add(pil);
      }
      // Central raised crown pediment & deep blue glazed portal atrium
      const crown = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(5.6, h * 0.22, 3.2), travStoneMat)
      );
      crown.position.set(0, h * 0.88 + 0.65, d * 0.1);
      group.add(crown);
      const blueGlass = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, h * 0.56, 0.6),
        shared.glassMat
      );
      blueGlass.position.set(0, h * 0.28 + 0.65, d * 0.39);
      group.add(blueGlass);
      // Iconic octagonal stone courtyard fountain planter directly in front (from official photo!)
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.8, 0.85, 8),
        travStoneMat
      );
      rim.position.set(0, 1.0, d / 2 + 4.4);
      group.add(rim);
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.2, 8),
        shared.waterMat
      );
      water.position.set(0, 1.38, d / 2 + 4.4);
      group.add(water);
      break;
    }

    case 'mosque': {
      // Exact twin-pier ivory archway portal + turquoise dome visible behind (from official photo!)
      addPlinth(group, w + 2, d + 4, shared.plinthMat, 0.5);
      // Monumental front twin square piers
      for (const side of [-1, 1]) {
        const pier = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(2.4, h * 0.86, 2.6), travStoneMat)
        );
        pier.position.set(side * 5.6, h * 0.43 + 0.5, d / 2 + 0.4);
        group.add(pier);
      }
      // Connecting flat inscription lintel with "مسجد دانشگاه" frieze band
      const lintel = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.0, 2.2), travStoneMat)
      );
      lintel.position.set(0, h * 0.52 + 0.5, d / 2 + 0.4);
      group.add(lintel);
      // Middle prayer hall volume
      const hall = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w - 2, h * 0.54, d - 1.5), wallMat)
      );
      hall.position.set(0, h * 0.27 + 0.5, -1.2);
      group.add(hall);
      // Bulbous turquoise dome centered behind the portal
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const r = Math.sin(Math.PI * (1 - t * 0.95)) * 3.8;
        pts.push(new THREE.Vector2(Math.max(0.05, r), Math.pow(t, 0.85) * 5.8));
      }
      const dome = castAndReceive(
        new THREE.Mesh(new THREE.LatheGeometry(pts, 24), domeTileMat)
      );
      dome.position.set(0, h * 0.54 + 0.5, -1.2);
      group.add(dome);
      const finial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.14, 2.0, 8),
        shared.goldMat
      );
      finial.position.set(0, h * 0.54 + 7.1, -1.2);
      group.add(finial);
      break;
    }

    case 'mahdiyeh': {
      addPlinth(group, w, d, shared.plinthMat, 0.4);
      const body = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, d), travStoneMat)
      );
      body.position.y = h * 0.36 + 0.4;
      group.add(body);
      const greenRoof = castAndReceive(
        new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.52, 2.8, 6), roofMat)
      );
      greenRoof.position.y = h * 0.72 + 1.8;
      group.add(greenRoof);
      break;
    }

    case 'dining-octagon': {
      // Exact iconic star/octagonal red-striped Dining Hall blueprint + wide entrance stairs from official photo!
      addPlinth(group, w + 2, d + 2, shared.plinthMat, 0.55);
      const core = castAndReceive(
        new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.2, h * 0.72, 8), wallMat)
      );
      core.position.y = h * 0.36 + 0.55;
      group.add(core);
      // Four angled radiating pitched crimson wings matching the official blueprint!
      for (let i = 0; i < 4; i++) {
        const wing = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(15.5, h * 0.62, 3.6), roofMat)
        );
        wing.rotation.y = (i * Math.PI) / 4;
        wing.position.y = h * 0.66 + 0.55;
        group.add(wing);
      }
      // Cream entrance portico & broad brick steps (from real photo hsu_dining.jpg)
      const portal = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(6.8, h * 0.7, 3.4), travStoneMat)
      );
      portal.position.set(0, h * 0.35 + 0.55, d / 2 - 0.2);
      group.add(portal);
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 3.2, 0.4),
        shared.glassMat
      );
      door.position.set(0, 2.2, d / 2 + 1.45);
      group.add(door);
      for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(11.0, 0.26, 1.3),
          brickWarmMat
        );
        step.position.set(0, 0.14 + s * 0.26, d / 2 + 3.0 - s * 0.8);
        group.add(step);
      }
      break;
    }

    case 'engineering-dumbbell': {
      // Iconic double-hexagonal dumbbell/butterfly blue blueprint on the official HSU map!
      addPlinth(group, w + 1.5, d + 1.5, shared.plinthMat, 0.5);
      // West & East octagonal hub pavilions
      for (const side of [-1, 1]) {
        const hub = castAndReceive(
          new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, h, 8), wallMat)
        );
        hub.position.set(side * 8.6, h / 2 + 0.5, 0);
        group.add(hub);
        const cap = castAndReceive(
          new THREE.Mesh(new THREE.CylinderGeometry(5.8, 5.8, 0.65, 8), roofMat)
        );
        cap.position.set(side * 8.6, h + 0.8, 0);
        group.add(cap);
      }
      // Central linking spine bridge
      const spine = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(12, h * 0.84, 5.2), wallMat)
      );
      spine.position.set(0, h * 0.42 + 0.5, 0);
      group.add(spine);
      const spineRoof = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 5.6), roofMat)
      );
      spineRoof.position.set(0, h * 0.84 + 0.78, 0);
      group.add(spineRoof);
      // Glazed atrium skylight along spine
      const skylight = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 1.0, 2.6),
        shared.glassMat
      );
      skylight.position.set(0, h * 0.84 + 1.35, 0);
      group.add(skylight);
      break;
    }

    case 'petroleum-cross': {
      // Exact cross/plus-shaped blue blueprint on the official HSU map!
      addPlinth(group, w + 1, d + 1, shared.plinthMat, 0.45);
      const barX = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w, h, d * 0.44), wallMat)
      );
      barX.position.y = h / 2 + 0.45;
      group.add(barX);
      const barZ = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, h, d), wallMat)
      );
      barZ.position.y = h / 2 + 0.45;
      group.add(barZ);
      const capX = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.55, d * 0.46), roofMat)
      );
      capX.position.y = h + 0.72;
      group.add(capX);
      const capZ = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.55, d + 0.3), roofMat)
      );
      capZ.position.y = h + 0.72;
      group.add(capZ);
      // Central research dome skylight
      const drum = castAndReceive(
        new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 1.6, 8), accentMat)
      );
      drum.position.y = h + 1.7;
      group.add(drum);
      break;
    }

    case 'sciences-combo': {
      // Exact two-building complex from official map:
      // Left (west): Pink C/E-shaped wing | Right (east): Blue stepped wing
      const pinkRoof = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.6 });
      const blueRoof = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.6 });
      // West C-shaped wing
      const wMain = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(4.5, h, d), wallMat));
      wMain.position.set(-11.2, h / 2 + 0.3, 0);
      group.add(wMain);
      for (const zOff of [-d * 0.36, 0, d * 0.36]) {
        const arm = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(9.5, h * 0.92, 3.4), wallMat)
        );
        arm.position.set(-7.6, h * 0.46 + 0.3, zOff);
        group.add(arm);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.45, 3.6), pinkRoof);
        cap.position.set(-7.6, h * 0.92 + 0.52, zOff);
        group.add(cap);
      }
      // East stepped blue wing
      for (let i = 0; i < 3; i++) {
        const step = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(5.6, h, d * 0.34), wallMat)
        );
        step.position.set(8.2 + (i === 1 ? -1.4 : 0), h / 2 + 0.3, -d * 0.33 + i * (d * 0.33));
        group.add(step);
        const bCap = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.5, d * 0.36), blueRoof);
        bCap.position.set(8.2 + (i === 1 ? -1.4 : 0), h + 0.55, -d * 0.33 + i * (d * 0.33));
        group.add(bCap);
      }
      break;
    }

    case 'humanities-court': {
      // Massive light-blue rectangular courtyard block (exact match to مجتمع آموزشی علوم انسانی!)
      addPlinth(group, w + 1.5, d + 1.5, shared.plinthMat, 0.45);
      const wt = 4.6;
      const front = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w, h, wt), wallMat));
      front.position.set(0, h / 2 + 0.45, d / 2 - wt / 2);
      group.add(front);
      const back = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w, h, wt), wallMat));
      back.position.set(0, h / 2 + 0.45, -d / 2 + wt / 2);
      group.add(back);
      for (const side of [-1, 1]) {
        const sw = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(wt, h, d - wt * 2), wallMat)
        );
        sw.position.set(side * (w / 2 - wt / 2), h / 2 + 0.45, 0);
        group.add(sw);
      }
      // Distinct light-blue courtyard roof rim
      const rNorth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, wt + 0.3), roofMat);
      rNorth.position.set(0, h + 0.7, -d / 2 + wt / 2);
      const rSouth = rNorth.clone();
      rSouth.position.z = d / 2 - wt / 2;
      const rWest = new THREE.Mesh(new THREE.BoxGeometry(wt + 0.3, 0.55, d + 0.4), roofMat);
      rWest.position.set(-w / 2 + wt / 2, h + 0.7, 0);
      const rEast = rWest.clone();
      rEast.position.x = w / 2 - wt / 2;
      group.add(rNorth, rSouth, rWest, rEast);
      // Shaded inner garden court
      const garden = new THREE.Mesh(
        new THREE.BoxGeometry(w - wt * 2 - 0.5, 0.2, d - wt * 2 - 0.5),
        shared.turfMat
      );
      garden.position.y = 0.55;
      garden.receiveShadow = true;
      group.add(garden);
      break;
    }

    case 'workshops': {
      // Exact strip of 6 industrial workshop & laboratory sheds north of خیابان کارآفرینی
      for (let i = 0; i < 6; i++) {
        const sx = -24 + i * 9.6;
        const shed = castAndReceive(
          new THREE.Mesh(new THREE.BoxGeometry(5.6, h, i % 2 === 0 ? d * 0.85 : d * 0.68), wallMat)
        );
        shed.position.set(sx, h / 2, i % 2 === 0 ? 0 : 1.0);
        group.add(shed);
        const sRoof = castAndReceive(
          new THREE.Mesh(
            new THREE.BoxGeometry(6.0, 0.55, (i % 2 === 0 ? d * 0.85 : d * 0.68) + 0.4),
            roofMat
          )
        );
        sRoof.position.set(sx, h + 0.25, i % 2 === 0 ? 0 : 1.0);
        group.add(sRoof);
      }
      break;
    }

    case 'dorm-cluster': {
      // Golestan: 4 angled striped residential blocks around a central pink pavilion!
      const pinkMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.55 });
      const corners: [number, number][] = [
        [-9.5, -7.2],
        [9.5, -7.2],
        [-9.5, 7.2],
        [9.5, 7.2],
      ];
      corners.forEach(([bx, bz], i) => {
        const blk = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(8.5, h, 4.8), wallMat));
        blk.position.set(bx, h / 2, bz);
        blk.rotation.y = i % 2 === 0 ? 0.55 : -0.55;
        group.add(blk);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.5, 5.0), roofMat);
        cap.position.set(bx, h + 0.25, bz);
        cap.rotation.y = blk.rotation.y;
        group.add(cap);
      });
      // Central pavilion matching pink rectangle on official map
      const centerHall = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(7.2, h * 0.58, 7.2), travStoneMat)
      );
      centerHall.position.set(6, h * 0.29, 0);
      group.add(centerHall);
      const centerCap = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.45, 7.5), pinkMat);
      centerCap.position.set(6, h * 0.58 + 0.22, 0);
      group.add(centerCap);
      break;
    }

    case 'dorm-rows': {
      // Andisheh: 2 neat rows of 5 angled residential blocks!
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 5; c++) {
          const bx = -11.2 + c * 5.6;
          const bz = r === 0 ? -4.2 : 4.2;
          const blk = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(4.4, h, 3.6), wallMat));
          blk.position.set(bx, h / 2, bz);
          blk.rotation.y = -0.25;
          group.add(blk);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.45, 3.8), roofMat);
          cap.position.set(bx, h + 0.22, bz);
          cap.rotation.y = -0.25;
          group.add(cap);
        }
      }
      break;
    }

    case 'dorm-bahar': {
      // Bahar: neat grid of 6 angled residential blocks!
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const bx = -9.0 + c * 9.0;
          const bz = r === 0 ? -4.2 : 4.2;
          const blk = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(6.2, h, 3.8), wallMat));
          blk.position.set(bx, h / 2, bz);
          blk.rotation.y = r === 0 ? 0.35 : -0.35;
          group.add(blk);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 4.0), roofMat);
          cap.position.set(bx, h + 0.22, bz);
          cap.rotation.y = blk.rotation.y;
          group.add(cap);
        }
      }
      break;
    }

    case 'sports-complex-fields': {
      // South half: Green grass football pitch (زمین چمن)
      const pitch = new THREE.Mesh(
        new THREE.BoxGeometry(12.5, 0.28, 10.2),
        shared.turfMat
      );
      pitch.position.set(-6.5, 0.14, 3.4);
      pitch.receiveShadow = true;
      group.add(pitch);
      const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const mid = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.04, 0.15), lineMat);
      mid.position.set(-6.5, 0.3, 3.4);
      group.add(mid);
      // North half: 6 outdoor multi-sport courts matching official map
      const courtColors = ['#15803d', '#b45309', '#166534', '#92400e', '#15803d', '#b45309'];
      for (let i = 0; i < 6; i++) {
        const cx = -11.0 + i * 4.4;
        const court = new THREE.Mesh(
          new THREE.BoxGeometry(3.6, 0.22, 6.2),
          new THREE.MeshStandardMaterial({ color: courtColors[i], roughness: 0.88 })
        );
        court.position.set(cx, 0.11, -5.8);
        court.receiveShadow = true;
        group.add(court);
      }
      break;
    }

    case 'sports-arena': {
      addPlinth(group, w, d, shared.plinthMat, 0.4);
      const body = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.65, d), wallMat));
      body.position.y = h * 0.325 + 0.4;
      group.add(body);
      const vault = castAndReceive(
        new THREE.Mesh(
          new THREE.CylinderGeometry(d * 0.5, d * 0.5, w + 0.4, 20, 1, false, 0, Math.PI),
          roofMat
        )
      );
      vault.rotation.z = Math.PI / 2;
      vault.scale.set(0.42, 1, 1);
      vault.position.y = h * 0.65 + 0.4;
      group.add(vault);
      break;
    }

    case 'pool': {
      addPlinth(group, w, d, shared.plinthMat, 0.4);
      const base = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.72, d), wallMat));
      base.position.y = h * 0.36 + 0.4;
      group.add(base);
      const cap = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.6, d + 0.5), roofMat));
      cap.position.y = h * 0.72 + 0.7;
      group.add(cap);
      const skylight = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.5, d * 0.48),
        shared.waterMat
      );
      skylight.position.y = h * 0.72 + 1.15;
      group.add(skylight);
      break;
    }

    case 'forest-park': {
      const lawn = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.22, d),
        shared.turfMat
      );
      lawn.position.y = 0.11;
      lawn.receiveShadow = true;
      group.add(lawn);
      break;
    }

    default: {
      addPlinth(group, w, d, shared.plinthMat, 0.4);
      const body = castAndReceive(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat));
      body.position.y = h / 2 + 0.4;
      group.add(body);
      const cap = castAndReceive(
        new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.5, d + 0.4), roofMat)
      );
      cap.position.y = h + 0.65;
      group.add(cap);
    }
  }

  return group;
}
