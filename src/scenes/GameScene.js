const GRAVITY = 800;
const JUMP_VELOCITY = -320;

const P_SPEED = -200;
const P_SPAWN_RATE = 1500;
const P_SPAWN_GAP = 200;
const P_WIDTH = 75;

export default class GameScene extends Phaser.Scene {
    constructor() {
        super("GameScene");
    }

    preload() {
        this.load.spritesheet("flappyVante", "/assets/davante.png", {
            frameWidth: 315,
            frameHeight: 350
        });

        this.load.audio("sfx_jump", "/assets/sound/jump.mp3");
        this.load.audio("sfx_point", "/assets/sound/point.mp3");
        this.load.audio("sfx_bigpoint", "/assets/sound/bigpoint.mp3");
        this.load.audio("sfx_dash", "/assets/sound/dash.mp3");
        this.load.audio("sfx_death", "/assets/sound/death.mp3");

        this.load.image("pipe_arriba", "/assets/columnup.png")
        this.load.image("pipe_abajo", "/assets/columndown.png")
        this.load.image("background", "/assets/grid.png");
    }

    create() {
        this.dashCounter = -1;
        this.counter = this.add.text(24, 24, this.dashCounter);
        this.isGameOver = false;
        const groundHeight = 20;
        this.upgroundPos = this.scale.height - groundHeight * 1.5;
        this.upground = this.add
            .rectangle(0, this.upgroundPos, this.scale.width, groundHeight, 0xFFBA13)
            .setOrigin(0, 0);
        
        this.ground = this.add
            .rectangle(0, this.scale.height - groundHeight, this.scale.width, groundHeight, 0xFF2413)
            .setOrigin(0, 0);

        this.backGround = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "background")
            .setOrigin(0, 0)
            .setDepth(-1000);

        const tileH = this.textures.get("background").getSourceImage().height;
        const scaleY = this.scale.height / tileH;
        this.backGround.setTileScale(scaleY, scaleY);
        
        this.physics.add.existing(this.ground, true);
        this.bird = this.physics.add.sprite(100, this.scale.height / 2, "flappyVante");
        this.bird.setScale(0.10);
        this.bird.body.setGravityY(GRAVITY);
        this.bird.setCollideWorldBounds(false);
        this.bird.setAngularDrag(200);
        this.physics.add.collider(this.bird, this.ground, () => {
            this.gameOver();
        });

        this.bird.body.setSize(
            this.bird.width * 0.6,
            this.bird.height * 0.6
        );
        
        this.bird.body.setOffset(
            this.bird.width * 0.2,
            this.bird.height * 0.2
        );

        this.pipes = this.physics.add.group({
            allowGravity: false,
            immovable: true
        });

        this.anims.create({
            key: "jump",
            frames: this.anims.generateFrameNumbers("flappyVante", { frames: [0,1,2,3,4,5,6,7,0] }),
            frameRate: 30,
            repeat: 0
        });

        this.anims.create({
            key: "dash",
            frames: this.anims.generateFrameNumbers("flappyVante", { frames: [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 0] }),
            frameRate: 20,
            repeat: 0
        });

        this.score = 0;
        this.scoreText = this.add.text(this.scale.width - 16, 16, "0", {
            fontSize: "32px",
            color: "#000",
            backgroundColor: "#ffffffaa",
            padding: { x: 10, y: 6 }
        }).setOrigin(1, 0);
        this.scoreZones = this.physics.add.group({
            allowGravity: false,
            immovable: true
        });

        this.physics.add.collider(this.bird, this.pipes, () => this.gameOver());
        this.physics.add.overlap(this.bird, this.scoreZones, (bird, zone) => {
            zone.destroy();
            this.score += 1;
            this.scoreText.setText(String(this.score));

            const isBig = this.score === 1 || this.score % 10 === 0;

            if (isBig) {
                const rot = Phaser.Math.FloatBetween(-0.25, 0.25);

                this.tweens.add({
                    targets: this.scoreText,
                    scaleX: 1.35,
                    scaleY: 1.35,
                    angle: Phaser.Math.RadToDeg(rot),
                    duration: 140,
                    ease: 'Back.Out',
                    yoyo: true,
                    onComplete: () => {
                        this.scoreText.setScale(1);
                        this.scoreText.setAngle(0);
                    }
                });

                this.cameras.main.shake(80, 0.003);
                this.sfx.bigpoint.play();
            } else {
                this.tweens.add({
                    targets: this.scoreText,
                    scaleX: 1.12,
                    scaleY: 1.12,
                    duration: 90,
                    ease: 'Sine.Out',
                    yoyo: true,
                    onComplete: () => {
                        this.scoreText.setScale(1);
                    }
                });
                this.sfx.point.play();
            }
        });

        this.pipeTimer = this.time.addEvent({
            delay: P_SPAWN_RATE,
            loop: true,
            callback: () => this.createPipes ()
        });

        this.sfx = {
            jump: this.sound.add("sfx_jump", { volume: 0.4 }),
            point: this.sound.add("sfx_point", { volume: 0.5 }),
            bigpoint: this.sound.add("sfx_bigpoint", { volume: 0.5 }),
            dash: this.sound.add("sfx_dash", { volume: 0.6 }),
            death: this.sound.add("sfx_death", { volume: 0.6 })
        };

        this.audioUnlocked = false;
        this.input.once("pointerdown", async () => {
            if (this.sound.locked) {
                await this.sound.unlock();
            }
            this.audioUnlocked = true;
        });

        this.input.on("pointerdown", () => {
            this.jump();
        });

        this.rKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.R
        );

        this.spaceKey = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        this.helpText = this.add.text(16, 16, "Tap/Click/Espacio para saltar", {
            fontSize: "10px",
            fontFamily: "Arial",
            color: "#000",
            backgroundColor: "#ffffffaa",
            padding: { x: 10, y: 6 }
        });

        this.dashText = this.add.text(16*3, 16*3, "Doble Tap/Click/Espacio para realizar un dash vertical", {
            fontSize: "10px",
            fontFamily: "Arial",
            color: "#000",
            backgroundColor: "#ffffffaa",
            padding: { x: 10, y: 6 }
        });

        this.resetText = this.add.text(16*16, 16, "R para reinciar", {
            fontSize: "10px",
            fontFamily: "Arial",
            color: "#000",
            backgroundColor: "#ffffffaa",
            padding: { x: 10, y: 6 }
        });
    }

    createPipes() {
        if (this.isGameOver) return;
        
        const w = this.scale.width;
        const h = this.scale.height;
        
        const groundHeight = 20;
        const marginTop = 80;
        const marginBottom = groundHeight + 80;
        const gapCenterY = Phaser.Math.Between(marginTop + 40, h - marginBottom - 40);
        const gapTopY = gapCenterY - P_SPAWN_GAP / 2;
        const gapBottomY = gapCenterY + P_SPAWN_GAP / 2;
        const startX = w + (P_WIDTH / 2);
        const topHeight = Math.max(10, gapTopY);
        const bottomHeight = Math.max(10, (h - groundHeight) - gapBottomY);
        
        const topPipe = this.pipes.create(startX, topHeight / 2, "pipe_arriba");
        topPipe.setImmovable(true).setDepth(50);
        topPipe.setDisplaySize(P_WIDTH, topHeight);
        topPipe.body.setAllowGravity(false);
        topPipe.setVelocityX(P_SPEED);
        topPipe.setDepth(-1);
        
        const bottomPipe = this.pipes.create(startX, gapBottomY + bottomHeight / 2, "pipe_abajo");
        bottomPipe.setImmovable(true).setDepth(50);
        bottomPipe.setDisplaySize(P_WIDTH, bottomHeight);
        bottomPipe.body.setAllowGravity(false);
        bottomPipe.setVelocityX(P_SPEED);
        bottomPipe.setDepth(-1);
        
        const zone = this.scoreZones.create(startX, gapCenterY, "");
        zone.setAlpha(0).setImmovable(true);
        zone.setDisplaySize(10, P_SPAWN_GAP);
        zone.body.setAllowGravity(false);
        zone.setVelocityX(P_SPEED);
    }

    jump() {
        if (this.isGameOver) return;
        if (this.helpText) this.helpText.destroy();
        if (this.dashText) this.dashText.destroy();
        if (this.resetText) this.resetText.destroy();

        if (this.dashCounter >= 5) {
            this.bird.setVelocityY(-(JUMP_VELOCITY * 2));
            this.bird.setAngularVelocity(JUMP_VELOCITY * 2);
            this.bird.play("dash")
            if (this.audioUnlocked) this.sfx.dash.play();
        } else {
            this.bird.setVelocityY(JUMP_VELOCITY);
            this.bird.setAngularVelocity(-JUMP_VELOCITY);
            this.bird.play("jump");
            if (this.audioUnlocked) this.sfx.jump.play();
        }
        this.dashCounter = 15;
    }

    gameOver() {
        if (this.isGameOver) return;

        this.isGameOver = true;
        this.bird.setTint(0xff0000);
        this.bird.setVelocity(0, 0);
        this.bird.setAngularVelocity(0);
        this.bird.body.setAllowGravity(false);
        this.gameOverText = this.add.text(
            this.scale.width / 2,
            this.scale.height / 2,
            "GAME OVER\nTap/Click para reiniciar.",
            {
                fontSize: "16px",
                color: "#ffffff",
                align: "center",
                backgroundColor: "#000000aa",
                padding: { x: 14, y: 10 }
            }
        ).setOrigin(0.5);

        if (this.pipeTimer) this.pipeTimer.remove(false);
        
        this.pipes.getChildren().forEach((pipe) => {
            pipe.body.setVelocityX(0);
        });
        this.scoreZones.getChildren().forEach((zone) => {
            zone.body.setVelocityX(0);
        });

        this.sfx.death.play();
        
        this.input.once("pointerdown", () => {
            this.scene.restart();
        });
    }

    update(t, d) {
        if (this.isGameOver) return;

        if (this.dashCounter > 0) this.dashCounter--;
        this.counter.setText(this.dashCounter);

        this.upground.setY(this.upgroundPos + Math.sin(t/3 * 0.005) * 5)

        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.jump();
        }

        if (Phaser.Input.Keyboard.JustDown(this.rKey)) {
            this.scene.restart();
        }

        this.pipes.getChildren().forEach((pipe) => {
            if (pipe.x < -P_WIDTH) {
                pipe.destroy();
            }
        });
        this.scoreZones.getChildren().forEach((zone) => {
            if (zone.x < -50) {
                zone.destroy();
            }
        });

        this.backGround.tilePositionX += 2
    }
}