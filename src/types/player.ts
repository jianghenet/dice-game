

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
  rule_id: string;
  rule_name: string;
  name: string;
  rule: string;
  odds: number;
  bet: number;
  result: string;
  constructor(name: string, rule: string, odds: number, bet: number, result: string, rule_id: string, rule_name: string){
    this.name = name;
    this.rule = rule;
    this.odds = odds;
    this.bet = bet;
    this.result = result;
    this.rule_id = rule_id;
    this.rule_name = rule_name;
  }
}

export const GAMBLE_RULES = [
  {
    id: 'big',
    name: '大',
    rule: '总点数11至17',
    odds: 1,
    description: '总点数11至17，赔率为1赔1'
  },
  {
    id: 'small',
    name: '小',
    rule: '总点数4至10',
    odds: 1,
    description: '总点数为4至10，赔率1赔1'
  },
  {
    id: 'pair',
    name: '对子',
    rule: '至少开出2颗相同的骰子',
    odds: 4,
    description: '投注至少开出2颗相同的骰子，赔率1赔4'
  },
  {
    id: 'specific_pair',
    name: '指定对子',
    rule: '至少开出2颗指定数字相同的骰子',
    odds: 12,
    description: '投注至少开出2颗指定数字相同的骰子，赔率1赔12',
    requiresSpecificNumber: true
  },
  {
    id: 'straight',
    name: '顺子',
    rule: '开出连数',
    odds: 5,
    description: '投注开出连数，赔率1赔5'
  },
  {
    id: 'triple',
    name: '豹子',
    rule: '开出3个相同',
    odds: 16,
    description: '投注开出3个相同，赔率1赔16'
  },
  {
    id: 'sum_4_17',
    name: '点数和4或17',
    rule: '点数和为4或17',
    odds: 20,
    description: '下注投出总和为4或17点，赔率1赔20'
  },
  {
    id: 'sum_5_16',
    name: '点数和5或16',
    rule: '点数和为5或16',
    odds: 18,
    description: '下注投出总和为5或16点，赔率1赔18'
  },
  {
    id: 'sum_6_15',
    name: '点数和6或15',
    rule: '点数和为6或15',
    odds: 14,
    description: '下注投出总和为6或15点，赔率1赔14'
  },
  {
    id: 'sum_7_14',
    name: '点数和7或14',
    rule: '点数和为7或14',
    odds: 12,
    description: '下注投出总和为7或14点，赔率1赔12'
  },
  {
    id: 'sum_8_13',
    name: '点数和8或13',
    rule: '点数和为8或13',
    odds: 8,
    description: '下注投出总和为8或13点赔率1赔8'
  },
  {
    id: 'sum_9_11',
    name: '点数和9或11',
    rule: '点数和为9或11',
    odds: 6,
    description: '下注投出总和为9或11点，赔率1赔6'
  },
  {
    id: 'sum_10_12',
    name: '点数和10或12',
    rule: '点数和为10或12',
    odds: 6,
    description: '下注投出总和为10或12点，赔率1赔6'
  }
]

export const DEFAULT_PLAYER_AVATARS = [
  "🧒", "👧", "👦", "🧑", "👩", "👨", "🧑‍🦱", "🧑‍🦰", "👱", "🧑‍🦳",
  "🧑‍🦲", "🧔", "🧓", "👲", "👳", "🧕", "👮", "👷", "💂", "🕵️",
  "🧑‍⚕️", "🧑‍🌾", "🧑‍🍳", "🧑‍🎓", "🧑‍🎤", "🧑‍🏫", "🧑‍🏭", "🧑‍💻", "🧑‍💼", "🧑‍🔧",
  "🧑‍🔬", "🧑‍🎨", "🧑‍🚒", "🧑‍✈️", "🧑‍🚀", "🧑‍⚖️", "👰", "🤵", "🫅", "👸",
  "🤴", "🦸", "🦹", "🥷", "🧑‍🎄", "🤶", "🎅", "🧙", "🧝", "🧛",
  "🧟", "🧞", "🧜", "🧚",
] as const;

export function getDefaultPlayerAvatar(playerId?: number | string, fallbackIndex = 0) {
  const parsedId = Number(playerId);
  const index = Number.isInteger(parsedId) && parsedId > 0
    ? parsedId - 1
    : fallbackIndex;

  return DEFAULT_PLAYER_AVATARS[((index % DEFAULT_PLAYER_AVATARS.length) + DEFAULT_PLAYER_AVATARS.length) % DEFAULT_PLAYER_AVATARS.length];
}

export class Player{
  name:string;
  id?: number;
  money: number;
  gambles: any[] = [];
  lastRoundGambles: any[] = []; // 存储上局的投注结果
  lastRoundProfit: number = 0; // 存储上局的盈亏
  history: {
    round: number;
    timestamp?: number;
    gambles: any[];
    profit: number;
    diceResult?: {
      sum: number;
      values: number[];
    };
  }[] = []; // 存储历史记录
  
  constructor(name:string, money:number, id?:number, gambles?: any[], lastRoundGambles?: any[], lastRoundProfit?: number){
    this.name = name;
    this.money = money;
    this.gambles = gambles || [];
    this.lastRoundGambles = lastRoundGambles || [];
    this.lastRoundProfit = lastRoundProfit || 0;
    this.id = id;
  }
  onAddGamble(gamble: any) {
    this.gambles.push(gamble);
  }
  clearGambles() {
    // 在清空当前下注之前，保存上局结果
    this.lastRoundGambles = [...this.gambles];
    this.gambles = [];
  }
  // 设置上局盈亏
  setLastRoundProfit(profit: number) {
    this.lastRoundProfit = profit;
  }
}