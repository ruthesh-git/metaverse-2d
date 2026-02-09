import Phaser from 'phaser';
import { socketService } from '../services/socket';

interface Player {
  sprite: Phaser.GameObjects.Rectangle;
  nameText: Phaser.GameObjects.Text;
  username?: string;
}

export class GameScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Rectangle;
  private playerText!: Phaser.GameObjects.Text;
  private otherPlayers: Map<string, Player> = new Map();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: any;
  private spaceWidth: number = 50;
  private spaceHeight: number = 50;
  private tileSize: number = 32;
  private myPosition = { x: 0, y: 0 };
  private canMove = true;
  private moveDelay = 200; // milliseconds between moves

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { spaceId: string; token: string }) {
    // Store space data
    this.registry.set('spaceId', data.spaceId);
    this.registry.set('token', data.token);
  }

 create() {
  const spaceId = this.registry.get('spaceId');
  const token = this.registry.get('token');

  // Create grid background
  this.createGrid();

  // Create player placeholder
  this.player = this.add.rectangle(0, 0, this.tileSize - 4, this.tileSize - 4, 0x6366f1);
  this.player.setStrokeStyle(2, 0x4f46e5);
  
  this.playerText = this.add.text(0, 0, 'You', {
    fontSize: '12px',
    color: '#ffffff',
    backgroundColor: '#00000088',
    padding: { x: 4, y: 2 },
  });
  this.playerText.setOrigin(0.5, -0.5);

  // Setup controls
  this.cursors = this.input.keyboard!.createCursorKeys();
  this.wasdKeys = this.input.keyboard!.addKeys({
    up: Phaser.Input.Keyboard.KeyCodes.W,
    down: Phaser.Input.Keyboard.KeyCodes.S,
    left: Phaser.Input.Keyboard.KeyCodes.A,
    right: Phaser.Input.Keyboard.KeyCodes.D,
  });

  // Setup camera
  this.cameras.main.setBounds(0, 0, this.spaceWidth * this.tileSize, this.spaceHeight * this.tileSize);
  this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
  this.cameras.main.setZoom(1.5);

  // IMPORTANT: Setup WebSocket AFTER everything is created
  // Use nextTick or time.delayedCall to ensure scene is fully ready
  this.time.delayedCall(100, () => {
    this.setupWebSocket(spaceId, token);
  });
}
  private createGrid() {
    const graphics = this.add.graphics();
    graphics.lineStyle(1, 0xe0e0e0, 0.5);

    // Draw vertical lines
    for (let i = 0; i <= this.spaceWidth; i++) {
      graphics.moveTo(i * this.tileSize, 0);
      graphics.lineTo(i * this.tileSize, this.spaceHeight * this.tileSize);
    }

    // Draw horizontal lines
    for (let i = 0; i <= this.spaceHeight; i++) {
      graphics.moveTo(0, i * this.tileSize);
      graphics.lineTo(this.spaceWidth * this.tileSize, i * this.tileSize);
    }

    graphics.strokePath();

    // Add background
    const bg = this.add.rectangle(
      (this.spaceWidth * this.tileSize) / 2,
      (this.spaceHeight * this.tileSize) / 2,
      this.spaceWidth * this.tileSize,
      this.spaceHeight * this.tileSize,
      0xfafafa
    );
    bg.setDepth(-1);
  }

  private setupWebSocket(spaceId: string, token: string) {
    // Handle space joined
    socketService.on('space-joined', (data: any) => {
      console.log('Space joined:', data);
      this.myPosition = { x: data.spawn.x, y: data.spawn.y };
      this.updatePlayerPosition(data.spawn.x, data.spawn.y);

      // Add existing users
      data.users.forEach((user: any) => {
        this.addOtherPlayer(user.id, user.x, user.y, user.username);
      });
    });

    // Handle user joined
    socketService.on('user-joined', (data: any) => {
      console.log('User joined:', data);
      this.addOtherPlayer(data.userId, data.x, data.y);
    });

    // Handle movement
    socketService.on('movement', (data: any) => {
      console.log('User moved:', data);
      this.updateOtherPlayer(data.userId, data.x, data.y);
    });

    // Handle user left
    socketService.on('user-left', (data: any) => {
      console.log('User left:', data);
      this.removeOtherPlayer(data.userId);
    });

    // Handle movement rejected
    socketService.on('movement-rejected', (data: any) => {
      console.log('Movement rejected, restoring position:', data);
      this.myPosition = { x: data.x, y: data.y };
      this.updatePlayerPosition(data.x, data.y);
      this.canMove = true;
    });

    // Handle errors
    socketService.on('error', (data: any) => {
      console.error('WebSocket error:', data);
      alert(`Error: ${data.message}`);
    });

    // Connect
    socketService.connect(spaceId, token);
  }

  private updatePlayerPosition(gridX: number, gridY: number) {
    const pixelX = gridX * this.tileSize + this.tileSize / 2;
    const pixelY = gridY * this.tileSize + this.tileSize / 2;
    
    this.player.setPosition(pixelX, pixelY);
    this.playerText.setPosition(pixelX, pixelY - this.tileSize / 2);
  }

  private addOtherPlayer(userId: string, gridX: number, gridY: number, username?: string) {
    if (this.otherPlayers.has(userId)) return;

    const pixelX = gridX * this.tileSize + this.tileSize / 2;
    const pixelY = gridY * this.tileSize + this.tileSize / 2;

    const sprite = this.add.rectangle(pixelX, pixelY, this.tileSize - 4, this.tileSize - 4, 0xec4899);
    sprite.setStrokeStyle(2, 0xdb2777);

    const nameText = this.add.text(pixelX, pixelY - this.tileSize / 2, username || userId.slice(0, 6), {
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#00000088',
      padding: { x: 4, y: 2 },
    });
    nameText.setOrigin(0.5, -0.5);

    this.otherPlayers.set(userId, { sprite, nameText, username });
  }

  private updateOtherPlayer(userId: string, gridX: number, gridY: number) {
    const player = this.otherPlayers.get(userId);
    if (!player) return;

    const pixelX = gridX * this.tileSize + this.tileSize / 2;
    const pixelY = gridY * this.tileSize + this.tileSize / 2;

    // Smooth movement
    this.tweens.add({
      targets: [player.sprite, player.nameText],
      x: pixelX,
      y: [pixelY, pixelY - this.tileSize / 2],
      duration: this.moveDelay,
      ease: 'Linear',
    });
  }

  private removeOtherPlayer(userId: string) {
    const player = this.otherPlayers.get(userId);
    if (!player) return;

    player.sprite.destroy();
    player.nameText.destroy();
    this.otherPlayers.delete(userId);
  }

  update() {
    if (!this.canMove) return;

    let newX = this.myPosition.x;
    let newY = this.myPosition.y;
    let moved = false;

    // Check for movement input
    if (Phaser.Input.Keyboard.JustDown(this.cursors.left) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.left)) {
      newX = Math.max(0, this.myPosition.x - 1);
      moved = true;
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.right) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.right)) {
      newX = Math.min(this.spaceWidth - 1, this.myPosition.x + 1);
      moved = true;
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.up)) {
      newY = Math.max(0, this.myPosition.y - 1);
      moved = true;
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down) || Phaser.Input.Keyboard.JustDown(this.wasdKeys.down)) {
      newY = Math.min(this.spaceHeight - 1, this.myPosition.y + 1);
      moved = true;
    }

    if (moved && (newX !== this.myPosition.x || newY !== this.myPosition.y)) {
      // Optimistically update position
      this.myPosition = { x: newX, y: newY };
      this.updatePlayerPosition(newX, newY);
      
      // Send to server
      socketService.move(newX, newY);
      
      // Prevent spam movement
      this.canMove = false;
      this.time.delayedCall(this.moveDelay, () => {
        this.canMove = true;
      });
    }
  }


}