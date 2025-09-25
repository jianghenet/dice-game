

/**
玩法法说明，下注与赔率：
骰子数量：3颗
一、大
总点数11至17，赔率为1赔1
二、小
总点数为4至10，赔率1赔1
三、对子
投注至少开出2颗相同的骰子，赔率1赔4
四、指定对子
投注至少开出2颗指定数字相同的骰子，赔率1赔12
五、顺子
投注开出连数，赔率1赔5
六、豹子
投注开出3个相同，赔率1赔16
七、点数总和玩法
7.1、下注投出总和为4或17点，赔率1赔20
7.2、下注投出总和为5或16点，赔率1赔18
7.3、下注投出总和为6或15点，赔率1赔14
7.4、下注投出总和为7或14点，赔率1赔12
7.5、下注投出总和为8或13点赔率1赔8
7.6、下注投出总和为9或11点，赔率1赔6
7.7、下注投出总和为10或12点，赔率1赔6
 */
export class Gamble{
  name: string;
  rule: string;
  odds: number;
  bet: number;
  result: string;
  constructor(name: string, rule: string, odds: number, bet: number, result: string){
    this.name = name;
    this.rule = rule;
    this.odds = odds;
    this.bet = bet;
    this.result = result;
  }
}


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