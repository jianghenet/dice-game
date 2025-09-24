
export class Player{
  name:string;
  id?: number;
  money: number;
  gambles: any[] = [];
  constructor(name:string, money:number){
    this.name = name;
    this.money = money;
  }
  onAddGamble(gamble: any) {
    this.gambles.push(gamble);
  }
  clearGambles() {
    this.gambles = [];
  }
}