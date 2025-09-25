
import { Player } from "./player";
export class DiceGamePannel {
  players: Player[] = [];
  callBacks: any = {};
  zhuangjia:any = {};
  gameState:string= 'betting';
  constructor() {
    this.players = [];
    this.callBacks = {};
    this.gameState='betting';
  }

  setGameState(state:string){
    this.gameState=state;
  }

  onAddPlayer(player: any) {
    player.id = this.players.length + 1;
    this.players.push(player);
  }
  onRemovePlayer(id: number){
    this.players = this.players.filter((player: any) => player.id !== id);
  }
  onDiceRolled(name:string, callBack: Function) {
    this.callBacks[name] = callBack;
  }

  onRollComplete(value: any) {
    this.callBacks.diceResult(value);
    this.callBacks.zhuangjia(value);
    this.callBacks.players(value);
    this.setGameState('betting');
  }
  
  calcPlayers() {
    return []
  }

  onBet(player_id: string|number, gamble: any){
    let player = this.players.find((player: Player) => player.id === player_id);
    if (player) {
      player.onAddGamble(gamble);
    }
  }
}