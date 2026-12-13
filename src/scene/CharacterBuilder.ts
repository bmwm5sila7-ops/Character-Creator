import * as THREE from 'three';
import { AvatarConfig } from '../types/avatar';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  capePivot: THREE.Object3D | null;
  emissiveAccentMat: THREE.MeshStandardMaterial | null;
  dispose: () => void;
}

function createFabricTexture(contrast = 14): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const shade = 225 + (((x + y) % 8 === 0 ? 1 : -1) * contrast);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ProceduralCharacterBuilder {
  private fabricTex: THREE.CanvasTexture;
  private trackedDisposables: Array<{ dispose: () => void }> = [];

  constructor() {
    this.fabricTex = createFabricTexture(12);
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.trackedDisposables.push(item);
    return item;
  }

  private makeGeo<T extends THREE.BufferGeometry>(geo: T): T {
    return this.track(geo);
  }

  private makeMat<T extends THREE.Material>(mat: T): T {
    return this.track(mat);
  }

  public disposeAll(): void {
    for (const item of this.trackedDisposables) {
      item.dispose();
    }
    this.trackedDisposables = [];
  }

  public disposePermanent(): void {
    this.disposeAll();
    this.fabricTex.dispose();
  }

  public build(
    config: AvatarConfig,
    isSoftwareGl: boolean,
    maxAnisotropy: number,
  ): CharacterRig {
    this.disposeAll();
    this.fabricTex.anisotropy = maxAnisotropy;

    const root = new THREE.Group();
    root.name = 'ProceduralCharacter';

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Proportions
    const h = config.height; // 0.85..1.18
    const tw = config.torsoWidth; // 0.82..1.22
    const ls = config.limbScale; // 0.85..1.20
    const hs = config.headScale; // 0.88..1.15

    // Shared calibrated PBR materials
    const skinMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.skinColor,
        roughness: 0.58,
        metalness: 0.02,
      }),
    );

    const hairMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.hairColor,
        roughness: 0.65,
        metalness: 0.08,
      }),
    );

    const topMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.topColor,
        map: config.topStyle === 'armor' ? null : this.fabricTex,
        roughness: config.topStyle === 'armor' ? 0.28 : config.topStyle === 'jacket' ? 0.48 : 0.84,
        metalness: config.topStyle === 'armor' ? 0.72 : 0.04,
      }),
    );

    const topAccentMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.topAccentColor,
        roughness: config.topStyle === 'armor' ? 0.2 : 0.45,
        metalness: config.topStyle === 'armor' ? 0.82 : 0.15,
        emissive: config.topStyle === 'armor' ? new THREE.Color(config.topAccentColor) : new THREE.Color(0x000000),
        emissiveIntensity: config.topStyle === 'armor' ? 0.45 : 0,
      }),
    );

    const bottomMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.bottomColor,
        map: this.fabricTex,
        roughness: 0.8,
        metalness: 0.04,
      }),
    );

    const shoeMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.shoeColor,
        roughness: config.shoeStyle === 'loafers' ? 0.32 : 0.48,
        metalness: config.shoeStyle === 'cyberboots' ? 0.55 : 0.08,
      }),
    );

    const shoeSoleMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.shoeStyle === 'cyberboots' ? config.topAccentColor : '#e2e8f0',
        roughness: 0.5,
        metalness: 0.1,
        emissive:
          config.shoeStyle === 'cyberboots'
            ? new THREE.Color(config.topAccentColor)
            : new THREE.Color(0x000000),
        emissiveIntensity: config.shoeStyle === 'cyberboots' ? 0.5 : 0,
      }),
    );

    const accMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.accessoryColor,
        roughness: config.headwear === 'crown' || config.backGear === 'jetpack' ? 0.22 : 0.5,
        metalness: config.headwear === 'crown' || config.backGear === 'jetpack' ? 0.88 : 0.15,
      }),
    );

    const darkTrimMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: '#161b24',
        roughness: 0.35,
        metalness: 0.55,
      }),
    );

    const metalTrimMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        roughness: 0.2,
        metalness: 0.9,
      }),
    );

    // Anatomical heights (ground = 0)
    const shoeHeight = 0.095;
    const legLength = 0.78 * h;
    const pelvisY = shoeHeight + legLength;
    const torsoHeight = 0.52 * h;
    const shoulderY = pelvisY + torsoHeight - 0.05;
    const neckY = pelvisY + torsoHeight + 0.04;
    const headCenterY = neckY + 0.17 * hs;

    const hipX = 0.105 * tw;
    const shoulderX = 0.225 * tw + 0.03 * ls;

    // 1. LEGS & SHOES (grounded at y = 0)
    const buildLeg = (side: -1 | 1) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * hipX, 0, 0);

      const thighRadius = 0.072 * ls * (0.92 + tw * 0.08);
      const calfRadius = 0.056 * ls;

      if (config.bottomStyle === 'shorts' || config.bottomStyle === 'skirt') {
        // Upper leg covered by shorts or exposed below skirt
        if (config.bottomStyle === 'shorts') {
          const shortMesh = new THREE.Mesh(
            this.makeGeo(new THREE.CylinderGeometry(thighRadius * 1.12, thighRadius * 1.04, legLength * 0.44, 16)),
            bottomMat,
          );
          shortMesh.position.y = shoeHeight + legLength * 0.78;
          shortMesh.castShadow = true;
          shortMesh.receiveShadow = true;
          legGroup.add(shortMesh);
        } else {
          // Thigh skin under skirt
          const thighSkin = new THREE.Mesh(
            this.makeGeo(new THREE.CylinderGeometry(thighRadius * 0.96, thighRadius * 0.85, legLength * 0.48, 16)),
            skinMat,
          );
          thighSkin.position.y = shoeHeight + legLength * 0.76;
          thighSkin.castShadow = true;
          legGroup.add(thighSkin);
        }

        // Exposed lower leg skin
        const lowerLeg = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(thighRadius * 0.82, calfRadius * 0.82, legLength * 0.56, 16)),
          skinMat,
        );
        lowerLeg.position.y = shoeHeight + legLength * 0.28;
        lowerLeg.castShadow = true;
        lowerLeg.receiveShadow = true;
        legGroup.add(lowerLeg);
      } else {
        // Full pants (jeans or cargo)
        const thigh = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(thighRadius * 1.08, thighRadius * 0.96, legLength * 0.52, 16)),
          bottomMat,
        );
        thigh.position.y = shoeHeight + legLength * 0.74;
        thigh.castShadow = true;
        thigh.receiveShadow = true;
        legGroup.add(thigh);

        const shin = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(thighRadius * 0.94, calfRadius * 0.98, legLength * 0.5, 16)),
          bottomMat,
        );
        shin.position.y = shoeHeight + legLength * 0.25;
        shin.castShadow = true;
        shin.receiveShadow = true;
        legGroup.add(shin);

        if (config.bottomStyle === 'cargo') {
          // Side cargo pocket
          const pocket = new THREE.Mesh(
            this.makeGeo(new THREE.BoxGeometry(0.038, 0.13, 0.095)),
            topAccentMat,
          );
          pocket.position.set(side * (thighRadius * 1.05), shoeHeight + legLength * 0.65, 0.01);
          pocket.castShadow = true;
          legGroup.add(pocket);
        } else {
          // Rolled jeans cuff
          const cuff = new THREE.Mesh(
            this.makeGeo(new THREE.CylinderGeometry(calfRadius * 1.05, calfRadius * 1.05, 0.045, 16)),
            darkTrimMat,
          );
          cuff.position.y = shoeHeight + 0.03;
          legGroup.add(cuff);
        }
      }

      // SHOES (bottom strictly at y = 0)
      const shoeGroup = new THREE.Group();
      const soleThickness = 0.032;

      const sole = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.115 * ls, soleThickness, 0.23 * ls)),
        shoeSoleMat,
      );
      sole.position.set(0, soleThickness / 2, 0.032 * ls);
      sole.castShadow = true;
      sole.receiveShadow = true;
      shoeGroup.add(sole);

      const upperHeight = config.shoeStyle === 'boots' || config.shoeStyle === 'cyberboots' ? 0.16 : 0.075;
      const upper = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.106 * ls, upperHeight, 0.205 * ls)),
        shoeMat,
      );
      upper.position.set(0, soleThickness + upperHeight / 2 - 0.004, 0.025 * ls);
      upper.castShadow = true;
      upper.receiveShadow = true;
      shoeGroup.add(upper);

      // Rounded toe cap
      const toeCap = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.052 * ls, 14, 12)),
        config.shoeStyle === 'sneakers' ? shoeSoleMat : shoeMat,
      );
      toeCap.scale.set(1.0, 0.68, 1.15);
      toeCap.position.set(0, soleThickness + 0.032, 0.115 * ls);
      toeCap.castShadow = true;
      shoeGroup.add(toeCap);

      if (config.shoeStyle === 'boots' || config.shoeStyle === 'cyberboots') {
        const shaft = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(calfRadius * 1.12, calfRadius * 1.05, 0.18, 16)),
          shoeMat,
        );
        shaft.position.set(0, soleThickness + 0.15, -0.01);
        shaft.castShadow = true;
        shoeGroup.add(shaft);

        const strap = new THREE.Mesh(
          this.makeGeo(new THREE.TorusGeometry(calfRadius * 1.14, 0.012, 8, 20)),
          config.shoeStyle === 'cyberboots' ? topAccentMat : metalTrimMat,
        );
        strap.rotation.x = Math.PI / 2;
        strap.position.set(0, soleThickness + 0.19, -0.01);
        shoeGroup.add(strap);
      } else if (config.shoeStyle === 'sneakers') {
        // Laces strip
        const tongue = new THREE.Mesh(
          this.makeGeo(new THREE.BoxGeometry(0.055 * ls, 0.02, 0.08 * ls)),
          shoeSoleMat,
        );
        tongue.rotation.x = -0.35;
        tongue.position.set(0, soleThickness + 0.072, 0.055 * ls);
        shoeGroup.add(tongue);
      } else if (config.shoeStyle === 'loafers') {
        const buckle = new THREE.Mesh(
          this.makeGeo(new THREE.BoxGeometry(0.05 * ls, 0.012, 0.025 * ls)),
          metalTrimMat,
        );
        buckle.position.set(0, soleThickness + 0.075, 0.06 * ls);
        shoeGroup.add(buckle);
      }

      legGroup.add(shoeGroup);
      bodyGroup.add(legGroup);
    };

    buildLeg(-1);
    buildLeg(1);

    // 2. PELVIS & SKIRT/WAISTBAND
    const pelvisMesh = new THREE.Mesh(
      this.makeGeo(new THREE.CylinderGeometry(0.165 * tw, 0.172 * tw, 0.13, 20)),
      bottomMat,
    );
    pelvisMesh.scale.set(1, 1, 0.72);
    pelvisMesh.position.y = pelvisY;
    pelvisMesh.castShadow = true;
    pelvisMesh.receiveShadow = true;
    bodyGroup.add(pelvisMesh);

    if (config.bottomStyle === 'skirt') {
      // Pleated flared skirt via LatheGeometry
      const pts = [
        new THREE.Vector2(0.155 * tw, 0.06),
        new THREE.Vector2(0.19 * tw, -0.05),
        new THREE.Vector2(0.245 * tw, -0.26),
        new THREE.Vector2(0.23 * tw, -0.26),
        new THREE.Vector2(0.145 * tw, 0.06),
      ];
      const skirtGeo = this.makeGeo(new THREE.LatheGeometry(pts, 24));
      const skirtMesh = new THREE.Mesh(skirtGeo, bottomMat);
      skirtMesh.scale.set(1, 1, 0.8);
      skirtMesh.position.y = pelvisY + 0.02;
      skirtMesh.castShadow = true;
      skirtMesh.receiveShadow = true;
      bodyGroup.add(skirtMesh);
    }

    // Belt + metal buckle
    const belt = new THREE.Mesh(
      this.makeGeo(new THREE.CylinderGeometry(0.172 * tw, 0.172 * tw, 0.042, 20)),
      darkTrimMat,
    );
    belt.scale.set(1, 1, 0.74);
    belt.position.y = pelvisY + 0.045;
    bodyGroup.add(belt);

    const beltBuckle = new THREE.Mesh(
      this.makeGeo(new THREE.BoxGeometry(0.065, 0.046, 0.025)),
      metalTrimMat,
    );
    beltBuckle.position.set(0, pelvisY + 0.045, 0.128 * tw);
    bodyGroup.add(beltBuckle);

    // 3. TORSO GROUP (Upper body + Top Garment + Arms + Back Gear + Head)
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = pelvisY + 0.06;
    bodyGroup.add(torsoGroup);

    const localShoulderY = shoulderY - (pelvisY + 0.06);
    const localNeckY = neckY - (pelvisY + 0.06);

    // Core sculpted torso using LatheGeometry for smooth athletic taper
    const torsoProfile = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.16 * tw, 0.01),
      new THREE.Vector2(0.15 * tw, torsoHeight * 0.28),
      new THREE.Vector2(0.215 * tw, torsoHeight * 0.78),
      new THREE.Vector2(0.185 * tw, torsoHeight * 0.94),
      new THREE.Vector2(0.085, torsoHeight),
      new THREE.Vector2(0.01, torsoHeight),
    ];
    const torsoGeo = this.makeGeo(new THREE.LatheGeometry(torsoProfile, 24));
    const torsoMesh = new THREE.Mesh(torsoGeo, topMat);
    torsoMesh.scale.set(1, 1, 0.68);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torsoGroup.add(torsoMesh);

    // Top-specific garment details
    if (config.topStyle === 'tshirt') {
      const collar = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.095, 0.018, 10, 24)),
        topAccentMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, torsoHeight - 0.01, 0.008);
      torsoGroup.add(collar);

      const stripe = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.22 * tw, 0.045, 0.02)),
        topAccentMat,
      );
      stripe.position.set(0, torsoHeight * 0.62, 0.138 * tw);
      torsoGroup.add(stripe);
    } else if (config.topStyle === 'hoodie') {
      // Hood folded behind neck
      const hoodRing = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.12, 0.042, 12, 24)),
        topMat,
      );
      hoodRing.rotation.x = Math.PI / 2 + 0.25;
      hoodRing.position.set(0, torsoHeight - 0.01, -0.035);
      hoodRing.castShadow = true;
      torsoGroup.add(hoodRing);

      // Front kangaroo pocket
      const pocket = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.21 * tw, 0.13, 0.04)),
        topAccentMat,
      );
      pocket.position.set(0, torsoHeight * 0.2, 0.115 * tw);
      pocket.castShadow = true;
      torsoGroup.add(pocket);

      // Drawstrings
      for (const s of [-1, 1]) {
        const stringMesh = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.15, 8)),
          topAccentMat,
        );
        stringMesh.position.set(s * 0.045, torsoHeight * 0.74, 0.138 * tw);
        torsoGroup.add(stringMesh);
      }
    } else if (config.topStyle === 'jacket') {
      // High collar + open zipper + inner shirt panel
      const innerShirt = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.09 * tw, torsoHeight * 0.82, 0.03)),
        topAccentMat,
      );
      innerShirt.position.set(0, torsoHeight * 0.5, 0.132 * tw);
      torsoGroup.add(innerShirt);

      for (const s of [-1, 1]) {
        const lapel = new THREE.Mesh(
          this.makeGeo(new THREE.BoxGeometry(0.055 * tw, torsoHeight * 0.78, 0.032)),
          darkTrimMat,
        );
        lapel.position.set(s * 0.065 * tw, torsoHeight * 0.52, 0.135 * tw);
        lapel.rotation.z = -s * 0.08;
        torsoGroup.add(lapel);
      }

      const jacketCollar = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.075, 20, 1, true, Math.PI * 0.2, Math.PI * 1.6)),
        topMat,
      );
      jacketCollar.material = topMat.clone();
      this.track(jacketCollar.material);
      jacketCollar.material.side = THREE.DoubleSide;
      jacketCollar.position.set(0, torsoHeight + 0.015, -0.005);
      torsoGroup.add(jacketCollar);
    } else if (config.topStyle === 'armor') {
      // Sculpted chestplate + glowing energy core + shoulder pauldrons
      const chestPlate = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.32 * tw, torsoHeight * 0.48, 0.19 * tw)),
        topMat,
      );
      chestPlate.position.set(0, torsoHeight * 0.68, 0.02);
      chestPlate.castShadow = true;
      torsoGroup.add(chestPlate);

      const coreHousing = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.035, 16)),
        darkTrimMat,
      );
      coreHousing.rotation.x = Math.PI / 2;
      coreHousing.position.set(0, torsoHeight * 0.7, 0.115 * tw);
      torsoGroup.add(coreHousing);

      const coreGlow = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 16)),
        topAccentMat,
      );
      coreGlow.rotation.x = Math.PI / 2;
      coreGlow.position.set(0, torsoHeight * 0.7, 0.118 * tw);
      torsoGroup.add(coreGlow);

      for (const s of [-1, 1]) {
        const pauldron = new THREE.Mesh(
          this.makeGeo(new THREE.SphereGeometry(0.105 * ls, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
          topMat,
        );
        pauldron.position.set(s * (shoulderX + 0.01), localShoulderY + 0.03, 0);
        pauldron.rotation.z = -s * 0.35;
        pauldron.castShadow = true;
        torsoGroup.add(pauldron);
      }
    } else if (config.topStyle === 'coat') {
      // Long coat lower flare + lapels
      const coatSkirtPts = [
        new THREE.Vector2(0.165 * tw, 0.05),
        new THREE.Vector2(0.21 * tw, -0.18),
        new THREE.Vector2(0.24 * tw, -0.36),
        new THREE.Vector2(0.22 * tw, -0.36),
        new THREE.Vector2(0.155 * tw, 0.05),
      ];
      const coatHem = new THREE.Mesh(
        this.makeGeo(new THREE.LatheGeometry(coatSkirtPts, 20, Math.PI * 0.18, Math.PI * 1.64)),
        topMat,
      );
      coatHem.material = topMat.clone();
      this.track(coatHem.material);
      coatHem.material.side = THREE.DoubleSide;
      coatHem.scale.set(1, 1, 0.78);
      coatHem.position.y = 0.02;
      coatHem.castShadow = true;
      torsoGroup.add(coatHem);

      const sash = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.155 * tw, 0.022, 10, 24)),
        topAccentMat,
      );
      sash.rotation.x = Math.PI / 2;
      sash.scale.set(1, 0.74, 1);
      sash.position.set(0, 0.07, 0);
      torsoGroup.add(sash);
    }

    // 4. ARMS (Articulated pivots at shoulder sockets)
    const buildArm = (side: -1 | 1): THREE.Group => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * shoulderX, localShoulderY, 0);
      armPivot.rotation.z = side * 0.09; // Natural relaxed A-pose

      const armRadius = 0.052 * ls;
      const upperArmLen = 0.25 * h;
      const forearmLen = 0.24 * h;

      // Shoulder sphere
      const isShortSleeve = config.topStyle === 'tshirt';
      const sleeveMat = topMat;

      const shoulderBall = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(armRadius * 1.22, 16, 14)),
        sleeveMat,
      );
      shoulderBall.castShadow = true;
      armPivot.add(shoulderBall);

      // Upper arm
      const upperGeo = this.makeGeo(
        new THREE.CylinderGeometry(armRadius * 1.1, armRadius * 0.96, upperArmLen, 16),
      );
      const upperArm = new THREE.Mesh(upperGeo, sleeveMat);
      upperArm.position.y = -upperArmLen / 2;
      upperArm.castShadow = true;
      armPivot.add(upperArm);

      // Forearm
      const forearmMat = isShortSleeve ? skinMat : sleeveMat;
      const forearm = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(armRadius * 0.94, armRadius * 0.76, forearmLen, 16)),
        forearmMat,
      );
      forearm.position.y = -upperArmLen - forearmLen / 2 + 0.02;
      forearm.castShadow = true;
      armPivot.add(forearm);

      // Cuff for hoodie/jacket/armor
      if (!isShortSleeve) {
        const cuff = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(armRadius * 0.85, armRadius * 0.85, 0.035, 16)),
          topAccentMat,
        );
        cuff.position.y = -upperArmLen - forearmLen + 0.035;
        armPivot.add(cuff);
      }

      // Hand + thumb
      const handY = -upperArmLen - forearmLen;
      const hand = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(armRadius * 0.88, 14, 12)),
        skinMat,
      );
      hand.scale.set(0.85, 1.25, 0.68);
      hand.position.y = handY - 0.025;
      hand.castShadow = true;
      armPivot.add(hand);

      const thumb = new THREE.Mesh(
        this.makeGeo(new THREE.CapsuleGeometry(0.013 * ls, 0.028 * ls, 4, 8)),
        skinMat,
      );
      thumb.position.set(-side * 0.032 * ls, handY - 0.015, 0.022);
      thumb.rotation.z = side * 0.5;
      armPivot.add(thumb);

      torsoGroup.add(armPivot);
      return armPivot;
    };

    const leftArmPivot = buildArm(-1);
    const rightArmPivot = buildArm(1);

    // 5. BACK GEAR (Backpack / Cape / Jetpack)
    let capePivot: THREE.Object3D | null = null;
    if (config.backGear === 'backpack') {
      const pack = new THREE.Group();
      pack.position.set(0, torsoHeight * 0.52, -0.15 * tw);

      const mainBody = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.24 * tw, 0.3, 0.14)),
        accMat,
      );
      mainBody.castShadow = true;
      pack.add(mainBody);

      const topFlap = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.25 * tw, 0.07, 0.15)),
        darkTrimMat,
      );
      topFlap.position.y = 0.13;
      pack.add(topFlap);

      const frontPocket = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.18 * tw, 0.12, 0.04)),
        topAccentMat,
      );
      frontPocket.position.set(0, -0.05, -0.08);
      pack.add(frontPocket);

      torsoGroup.add(pack);
    } else if (config.backGear === 'cape') {
      capePivot = new THREE.Group();
      capePivot.position.set(0, torsoHeight - 0.02, -0.115 * tw);
      capePivot.rotation.x = 0.14;

      const capeShape = new THREE.Shape();
      capeShape.moveTo(-0.19 * tw, 0);
      capeShape.lineTo(0.19 * tw, 0);
      capeShape.lineTo(0.32 * tw, -torsoHeight - 0.42 * h);
      capeShape.lineTo(-0.32 * tw, -torsoHeight - 0.42 * h);
      capeShape.closePath();

      const capeGeo = this.makeGeo(
        new THREE.ExtrudeGeometry(capeShape, {
          depth: 0.018,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 2,
        }),
      );
      const capeMesh = new THREE.Mesh(capeGeo, accMat);
      capeMesh.castShadow = true;
      capeMesh.receiveShadow = true;
      capePivot.add(capeMesh);

      for (const s of [-1, 1]) {
        const clasp = new THREE.Mesh(
          this.makeGeo(new THREE.SphereGeometry(0.024, 12, 10)),
          metalTrimMat,
        );
        clasp.position.set(s * 0.16 * tw, 0.01, 0.02);
        capePivot.add(clasp);
      }
      torsoGroup.add(capePivot);
    } else if (config.backGear === 'jetpack') {
      const jetGroup = new THREE.Group();
      jetGroup.position.set(0, torsoHeight * 0.56, -0.15 * tw);

      const chassis = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.22 * tw, 0.24, 0.09)),
        darkTrimMat,
      );
      chassis.castShadow = true;
      jetGroup.add(chassis);

      for (const s of [-1, 1]) {
        const thruster = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.048, 0.055, 0.28, 16)),
          accMat,
        );
        thruster.position.set(s * 0.095 * tw, -0.02, -0.02);
        thruster.castShadow = true;
        jetGroup.add(thruster);

        const nozzle = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.036, 0.056, 0.06, 16)),
          metalTrimMat,
        );
        nozzle.position.set(s * 0.095 * tw, -0.17, -0.02);
        jetGroup.add(nozzle);

        const flameCore = new THREE.Mesh(
          this.makeGeo(new THREE.ConeGeometry(0.03, 0.075, 12)),
          topAccentMat,
        );
        flameCore.rotation.x = Math.PI;
        flameCore.position.set(s * 0.095 * tw, -0.22, -0.02);
        jetGroup.add(flameCore);
      }
      torsoGroup.add(jetGroup);
    }

    // 6. NECK & HEAD GROUP
    const neckMesh = new THREE.Mesh(
      this.makeGeo(new THREE.CylinderGeometry(0.064 * hs, 0.072 * hs, 0.12, 16)),
      skinMat,
    );
    neckMesh.position.y = localNeckY;
    neckMesh.castShadow = true;
    torsoGroup.add(neckMesh);

    const headGroup = new THREE.Group();
    headGroup.position.y = headCenterY - (pelvisY + 0.06);
    headGroup.scale.setScalar(hs);
    torsoGroup.add(headGroup);

    // Cranium + sculpted jaw
    const cranium = new THREE.Mesh(
      this.makeGeo(new THREE.SphereGeometry(0.165, 28, 24)),
      skinMat,
    );
    cranium.scale.set(0.95 * config.jawWidth, 1.08, 0.98);
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    headGroup.add(cranium);

    const jaw = new THREE.Mesh(
      this.makeGeo(new THREE.CylinderGeometry(0.132 * config.jawWidth, 0.088 * config.jawWidth, 0.095, 20)),
      skinMat,
    );
    jaw.scale.set(1, 1, 0.92);
    jaw.position.set(0, -0.095, 0.012);
    jaw.castShadow = true;
    headGroup.add(jaw);

    // Ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.034, 12, 10)),
        skinMat,
      );
      ear.scale.set(0.45, 1.15, 0.72);
      ear.position.set(s * 0.158 * config.jawWidth, -0.01, -0.01);
      headGroup.add(ear);
    }

    // EYES (Sclera + Iris + Pupil + Catchlight)
    const scleraMat = this.makeMat(
      new THREE.MeshPhysicalMaterial({
        color: '#f8fafc',
        roughness: 0.12,
        clearcoat: 0.9,
      }),
    );
    const irisMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: config.eyeColor,
        roughness: 0.25,
        metalness: 0.1,
      }),
    );
    const pupilMat = this.makeMat(
      new THREE.MeshBasicMaterial({ color: '#090d16' }),
    );
    const catchlightMat = this.makeMat(
      new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    );

    for (const s of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(s * 0.056, 0.016, 0.145);
      eyeGroup.scale.setScalar(config.eyeScale);
      eyeGroup.rotation.y = s * 0.14;

      const sclera = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.026, 16, 14)),
        scleraMat,
      );
      sclera.scale.set(1.05, 1.0, 0.65);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.0165, 14, 12)),
        irisMat,
      );
      iris.scale.set(1, 1, 0.45);
      iris.position.z = 0.013;
      eyeGroup.add(iris);

      const pupil = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.009, 10, 10)),
        pupilMat,
      );
      pupil.scale.set(1, 1, 0.45);
      pupil.position.z = 0.0175;
      eyeGroup.add(pupil);

      const catchlight = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.004, 8, 8)),
        catchlightMat,
      );
      catchlight.position.set(0.005, 0.005, 0.02);
      eyeGroup.add(catchlight);

      headGroup.add(eyeGroup);

      // EYEBROWS
      const brow = new THREE.Mesh(
        this.makeGeo(new THREE.CapsuleGeometry(0.0085, 0.044, 4, 8)),
        hairMat,
      );
      brow.rotation.z = Math.PI / 2;
      let browY = 0.056;
      let browTilt = 0;
      if (config.eyebrowStyle === 'determined') {
        browY = 0.05;
        browTilt = s * -0.26;
      } else if (config.eyebrowStyle === 'cheerful') {
        browY = 0.06;
        browTilt = s * 0.16;
      } else if (config.eyebrowStyle === 'surprised') {
        browY = 0.072;
        browTilt = s * 0.08;
      }
      brow.rotation.z += browTilt;
      brow.position.set(s * 0.056, browY, 0.154);
      headGroup.add(brow);
    }

    // NOSE
    const nose = new THREE.Mesh(
      this.makeGeo(new THREE.ConeGeometry(0.019, 0.042, 12)),
      skinMat,
    );
    nose.scale.setScalar(config.noseScale);
    nose.rotation.x = Math.PI * 0.36;
    nose.position.set(0, -0.02, 0.164);
    headGroup.add(nose);

    // MOUTH
    const mouthMat = this.makeMat(
      new THREE.MeshStandardMaterial({
        color: '#8f4742',
        roughness: 0.45,
      }),
    );
    if (config.mouthStyle === 'smile') {
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.036, -0.062, 0.148),
        new THREE.Vector3(0, -0.074, 0.158),
        new THREE.Vector3(0.036, -0.062, 0.148),
      ]);
      const smile = new THREE.Mesh(
        this.makeGeo(new THREE.TubeGeometry(smileCurve, 16, 0.007, 8, false)),
        mouthMat,
      );
      headGroup.add(smile);
    } else if (config.mouthStyle === 'smirk') {
      const smirkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.032, -0.068, 0.148),
        new THREE.Vector3(0.005, -0.069, 0.156),
        new THREE.Vector3(0.038, -0.056, 0.146),
      ]);
      const smirk = new THREE.Mesh(
        this.makeGeo(new THREE.TubeGeometry(smirkCurve, 16, 0.0065, 8, false)),
        mouthMat,
      );
      headGroup.add(smirk);
    } else if (config.mouthStyle === 'open') {
      const mouthOpen = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.022, 14, 12)),
        this.makeMat(new THREE.MeshStandardMaterial({ color: '#451218', roughness: 0.6 })),
      );
      mouthOpen.scale.set(1.2, 0.85, 0.45);
      mouthOpen.position.set(0, -0.068, 0.15);
      headGroup.add(mouthOpen);
    } else {
      const neutralMouth = new THREE.Mesh(
        this.makeGeo(new THREE.CapsuleGeometry(0.0055, 0.048, 4, 8)),
        mouthMat,
      );
      neutralMouth.rotation.z = Math.PI / 2;
      neutralMouth.position.set(0, -0.068, 0.154);
      headGroup.add(neutralMouth);
    }

    // 7. HAIRSTYLES (Multi-part sculpted groups)
    const hairGroup = new THREE.Group();
    if (config.hairStyle !== 'bald') {
      // Base scalp cap (for all non-bald styles)
      const scalp = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.172, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        hairMat,
      );
      scalp.scale.set(0.97 * config.jawWidth, 1.07, 1.01);
      scalp.rotation.x = -0.18;
      scalp.castShadow = true;
      hairGroup.add(scalp);

      if (config.hairStyle === 'short') {
        const fringe = new THREE.Mesh(
          this.makeGeo(new THREE.BoxGeometry(0.24, 0.055, 0.095)),
          hairMat,
        );
        fringe.position.set(0, 0.115, 0.105);
        fringe.rotation.x = 0.25;
        fringe.rotation.z = 0.06;
        fringe.castShadow = true;
        hairGroup.add(fringe);

        for (const s of [-1, 1]) {
          const sideBurn = new THREE.Mesh(
            this.makeGeo(new THREE.BoxGeometry(0.026, 0.085, 0.05)),
            hairMat,
          );
          sideBurn.position.set(s * 0.155 * config.jawWidth, 0.025, 0.035);
          hairGroup.add(sideBurn);
        }
      } else if (config.hairStyle === 'spiky') {
        const spikeOffsets: Array<[number, number, number, number, number]> = [
          [0, 0.19, 0.05, 0.28, 0],
          [-0.075, 0.175, 0.07, 0.35, 0.35],
          [0.075, 0.175, 0.07, 0.35, -0.35],
          [-0.05, 0.19, -0.03, -0.25, 0.3],
          [0.05, 0.19, -0.03, -0.25, -0.3],
          [0, 0.16, -0.11, -0.55, 0],
          [0, 0.14, 0.125, 0.65, 0],
        ];
        for (const [x, y, z, rx, rz] of spikeOffsets) {
          const spike = new THREE.Mesh(
            this.makeGeo(new THREE.ConeGeometry(0.052, 0.14, 8)),
            hairMat,
          );
          spike.position.set(x, y, z);
          spike.rotation.set(rx, 0, rz);
          spike.castShadow = true;
          hairGroup.add(spike);
        }
      } else if (config.hairStyle === 'long') {
        // Back curtain
        const backLocks = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.165, 0.195, 0.34, 18, 1, false, Math.PI * 0.55, Math.PI * 0.9)),
          hairMat,
        );
        backLocks.position.set(0, -0.08, -0.03);
        backLocks.castShadow = true;
        hairGroup.add(backLocks);

        // Side locks framing face
        for (const s of [-1, 1]) {
          const lockCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(s * 0.145, 0.08, 0.04),
            new THREE.Vector3(s * 0.175, -0.04, 0.05),
            new THREE.Vector3(s * 0.165, -0.2, 0.02),
          ]);
          const sideLock = new THREE.Mesh(
            this.makeGeo(new THREE.TubeGeometry(lockCurve, 12, 0.04, 10, false)),
            hairMat,
          );
          sideLock.castShadow = true;
          hairGroup.add(sideLock);
        }
      } else if (config.hairStyle === 'bob') {
        const bobShell = new THREE.Mesh(
          this.makeGeo(new THREE.SphereGeometry(0.188, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.68)),
          hairMat,
        );
        bobShell.position.set(0, 0.005, -0.015);
        bobShell.rotation.x = -0.22;
        bobShell.castShadow = true;
        hairGroup.add(bobShell);

        const bangs = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.16, 0.165, 0.055, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64)),
          hairMat,
        );
        bangs.position.set(0, 0.105, 0.02);
        hairGroup.add(bangs);
      } else if (config.hairStyle === 'ponytail') {
        const tie = new THREE.Mesh(
          this.makeGeo(new THREE.TorusGeometry(0.036, 0.012, 8, 16)),
          topAccentMat,
        );
        tie.position.set(0, 0.1, -0.165);
        tie.rotation.x = 0.5;
        hairGroup.add(tie);

        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.1, -0.17),
          new THREE.Vector3(0, 0.04, -0.24),
          new THREE.Vector3(0, -0.12, -0.25),
          new THREE.Vector3(0, -0.24, -0.22),
        ]);
        const tail = new THREE.Mesh(
          this.makeGeo(new THREE.TubeGeometry(tailCurve, 16, 0.048, 12, false)),
          hairMat,
        );
        tail.castShadow = true;
        hairGroup.add(tail);
      } else if (config.hairStyle === 'mohawk') {
        for (let i = 0; i < 6; i++) {
          const t = i / 5;
          const angle = -0.45 + t * 1.45;
          const fin = new THREE.Mesh(
            this.makeGeo(new THREE.BoxGeometry(0.042, 0.13, 0.07)),
            hairMat,
          );
          fin.position.set(0, Math.cos(angle) * 0.19, Math.sin(angle) * 0.17);
          fin.rotation.x = angle;
          fin.castShadow = true;
          hairGroup.add(fin);
        }
      }
    }
    headGroup.add(hairGroup);

    // 8. HEADWEAR ACCESSORIES
    if (config.headwear === 'cap') {
      const capGroup = new THREE.Group();
      const capDome = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.18, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        accMat,
      );
      capDome.position.set(0, 0.03, 0);
      capDome.rotation.x = -0.12;
      capDome.castShadow = true;
      capGroup.add(capDome);

      const visor = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.185, 0.2, 0.018, 18, 1, false, -Math.PI * 0.35, Math.PI * 0.7)),
        darkTrimMat,
      );
      visor.position.set(0, 0.055, 0.07);
      visor.rotation.x = 0.14;
      visor.castShadow = true;
      capGroup.add(visor);
      headGroup.add(capGroup);
    } else if (config.headwear === 'beanie') {
      const beanie = new THREE.Mesh(
        this.makeGeo(new THREE.SphereGeometry(0.182, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        accMat,
      );
      beanie.position.set(0, 0.04, -0.01);
      beanie.rotation.x = -0.2;
      beanie.castShadow = true;
      headGroup.add(beanie);

      const cuff = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.168, 0.028, 10, 24)),
        darkTrimMat,
      );
      cuff.rotation.x = Math.PI / 2 - 0.2;
      cuff.position.set(0, 0.068, 0.01);
      headGroup.add(cuff);
    } else if (config.headwear === 'headphones') {
      const band = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.185, 0.016, 10, 28, Math.PI)),
        darkTrimMat,
      );
      band.position.set(0, 0.02, 0);
      headGroup.add(band);

      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(
          this.makeGeo(new THREE.CylinderGeometry(0.058, 0.058, 0.044, 18)),
          accMat,
        );
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.182, 0.0, 0);
        cup.castShadow = true;
        headGroup.add(cup);
      }
    } else if (config.headwear === 'crown') {
      const band = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.138, 0.125, 0.042, 18, 1, true)),
        accMat,
      );
      band.material = accMat.clone();
      this.track(band.material);
      band.material.side = THREE.DoubleSide;
      band.position.set(0, 0.175, 0.01);
      headGroup.add(band);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const point = new THREE.Mesh(
          this.makeGeo(new THREE.ConeGeometry(0.022, 0.06, 6)),
          accMat,
        );
        point.position.set(Math.cos(a) * 0.132, 0.215, 0.01 + Math.sin(a) * 0.132);
        headGroup.add(point);
      }
    }

    // 9. EYEWEAR ACCESSORIES
    if (config.eyewear === 'glasses' || config.eyewear === 'sunglasses') {
      const isSunglasses = config.eyewear === 'sunglasses';
      const lensMat = this.makeMat(
        new THREE.MeshPhysicalMaterial({
          color: isSunglasses ? '#0f172a' : '#e0f2fe',
          roughness: 0.08,
          metalness: isSunglasses ? 0.35 : 0.05,
          transparent: true,
          opacity: isSunglasses ? 0.88 : 0.34,
          clearcoat: 1.0,
          transmission: isSoftwareGl || isSunglasses ? 0 : 0.65,
        }),
      );

      for (const s of [-1, 1]) {
        const rim = new THREE.Mesh(
          this.makeGeo(new THREE.TorusGeometry(0.042, 0.0055, 8, 20)),
          isSunglasses ? darkTrimMat : metalTrimMat,
        );
        rim.position.set(s * 0.058, 0.016, 0.168);
        headGroup.add(rim);

        const lens = new THREE.Mesh(
          this.makeGeo(new THREE.CircleGeometry(0.039, 18)),
          lensMat,
        );
        lens.position.set(s * 0.058, 0.016, 0.168);
        headGroup.add(lens);
      }

      const bridge = new THREE.Mesh(
        this.makeGeo(new THREE.BoxGeometry(0.036, 0.006, 0.008)),
        isSunglasses ? darkTrimMat : metalTrimMat,
      );
      bridge.position.set(0, 0.022, 0.172);
      headGroup.add(bridge);
    } else if (config.eyewear === 'visor') {
      const visorMat = this.makeMat(
        new THREE.MeshPhysicalMaterial({
          color: config.accessoryColor,
          emissive: new THREE.Color(config.accessoryColor),
          emissiveIntensity: 0.35,
          roughness: 0.1,
          metalness: 0.2,
          transparent: true,
          opacity: 0.78,
          clearcoat: 1.0,
          side: THREE.DoubleSide,
        }),
      );
      const visorShield = new THREE.Mesh(
        this.makeGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.068, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68)),
        visorMat,
      );
      visorShield.position.set(0, 0.018, 0.018);
      headGroup.add(visorShield);

      const visorRim = new THREE.Mesh(
        this.makeGeo(new THREE.TorusGeometry(0.168, 0.007, 8, 24, Math.PI * 0.72)),
        darkTrimMat,
      );
      visorRim.rotation.x = Math.PI / 2;
      visorRim.rotation.z = -Math.PI * 0.86;
      visorRim.position.set(0, 0.052, 0.018);
      headGroup.add(visorRim);
    }

    return {
      root,
      bodyGroup,
      torsoGroup,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      capePivot,
      emissiveAccentMat: topAccentMat,
      dispose: () => this.disposeAll(),
    };
  }
}
