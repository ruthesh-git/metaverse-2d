import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { GameScene } from '../scenes/GameScene';
import { useAuthStore } from '../store/authStore';
import './Game.css';

interface GameProps {
  spaceId: string;
}

export const Game = ({ spaceId }: GameProps) => {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (!gameRef.current || !token) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: gameRef.current,
      width: window.innerWidth,
      height: window.innerHeight - 60, // Subtract header height
      backgroundColor: '#fafafa',
      scene: [GameScene],
      physics: {
        default: 'arcade',
        arcade: {
          debug: false,
        },
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    };

    // Create game instance
    phaserGameRef.current = new Phaser.Game(config);

    // Pass data to scene
    phaserGameRef.current.scene.start('GameScene', { spaceId, token });

    // Handle window resize
    const handleResize = () => {
      if (phaserGameRef.current) {
        phaserGameRef.current.scale.resize(window.innerWidth, window.innerHeight - 60);
      }
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (phaserGameRef.current) {
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
      }
    };
  }, [spaceId, token]);

  return (
    <div className="game-container">
      <div ref={gameRef} className="game-canvas" />
      <div className="game-instructions">
        <p>🎮 Use Arrow Keys or WASD to move</p>
      </div>
    </div>
  );
};