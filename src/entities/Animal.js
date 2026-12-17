import Phaser from 'phaser';

// Friendly village animals (chickens, cats, dogs) that wander around cozy zones
export class Animal extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, textureKey, roamRadius = 40) {
    super(scene, x, y, textureKey, 0);

    this.homeX = x;
    this.homeY = y;
    this.roamRadius = roamRadius;
    this.textureKey = textureKey;
    this.speed = textureKey === 'animal_chicken' ? 18 : 22;
    this.target = { x, y };
    this.pauseTimer = Phaser.Math.Between(500, 2200);

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);
    this.body.setSize(10, 6);
    this.body.setOffset(3, 8);

    if (!scene.anims.exists(`${textureKey}-move`)) {
      scene.anims.create({
        key: `${textureKey}-move`,
        frames: [
          { key: textureKey, frame: 0 },
          { key: textureKey, frame: 1 },
        ],
        frameRate: 4,
        repeat: -1,
      });
    }
    this.play(`${textureKey}-move`);
  }

  pickNextTarget() {
    this.target = {
      x: this.homeX + Phaser.Math.Between(-this.roamRadius, this.roamRadius),
      y: this.homeY + Phaser.Math.Between(-this.roamRadius, this.roamRadius),
    };
  }

  update(delta) {
    this.setDepth(this.y);

    if (this.pauseTimer > 0) {
      this.pauseTimer -= delta;
      this.setVelocity(0, 0);
      if (this.pauseTimer <= 0) {
        this.pickNextTarget();
      }
      return;
    }

    const dist = Phaser.Math.Distance.Between(this.x, this.y, this.target.x, this.target.y);
    if (dist < 4) {
      this.setVelocity(0, 0);
      this.pauseTimer = Phaser.Math.Between(1400, 3500);
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.x, this.y, this.target.x, this.target.y);
    const vx = Math.cos(angle) * this.speed;
    const vy = Math.sin(angle) * this.speed;
    this.setVelocity(vx, vy);
    this.setFlipX(vx < 0);
  }
}
