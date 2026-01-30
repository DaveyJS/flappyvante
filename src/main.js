import Phaser from "phaser";
import GameScene from "./scenes/GameScene.js";

const config = {
    type: Phaser.AUTO,
    width: 360,
    height: 640,
    backgroundColor: "#70c5ce",
    physics: {
        default: "arcade",
    },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [GameScene]
};

new Phaser.Game(config);