
import { Player } from "./player";
export class DiceGamePannel {
  players: Player[] = [];
  callBacks: any = {};
  zhuangjia: any = {
    money: 200000 // 初始化庄家资金
  };
  gameState: string = 'betting';
  private currentRound: number = 1;
  private betActivityCallBacks: Function[] = [];
  
  // 获取当前回合数
  getCurrentRound(): number {
    return this.currentRound;
  }
  
  // 设置当前回合数
  setCurrentRound(round: number): void {
    this.currentRound = round;
  }
  constructor() {
    this.players = [];
    this.callBacks = {};
    this.gameState = 'betting';
    this.zhuangjia = {
      money: 200000 // 初始化庄家资金
    };
  }

  setGameState(state: string) {
    this.gameState = state;
    this.callBacks.gameState?.(state);
  }

  onAddPlayer(player: any) {
    // 确保player是Player类的实例，如果不是则创建新实例
    if (!(player instanceof Player)) {
      player = new Player(
        player.name || '未知玩家',
        player.money || 1000,
        this.players.length + 1
      );
    }
    // Keep IDs unique when players have been removed from the middle of the list.
    const playerId = Number(player.id);
    if (
      !Number.isInteger(playerId)
      || playerId <= 0
      || this.players.some(existingPlayer => Number(existingPlayer.id) === playerId)
    ) {
      player.id = Math.max(0, ...this.players.map(existingPlayer => Number(existingPlayer.id) || 0)) + 1;
    }
    // 确保player有onAddGamble方法
    if (typeof player.onAddGamble !== 'function') {
      player.onAddGamble = function(gamble: any) {
        this.gambles.push(gamble);
      };
    }
    this.players.push(player);
    this.notifyTablePlayersChanged();
  }
  onRemovePlayer(id: number) {
    this.players = this.players.filter((player: any) => player.id !== id);
    this.notifyTablePlayersChanged();
  }

  clearHistory() {
    this.players.forEach(player => {
      player.history = [];
    });
    this.notifyTablePlayersChanged();
  }
  onDiceRolled(name: string, callBack: Function) {
    this.callBacks[name] = callBack;
  }

  onTablePlayersChange(callBack: (players: Player[]) => void) {
    this.callBacks.tablePlayers = callBack;
  }

  private notifyTablePlayersChanged() {
    this.callBacks.tablePlayers?.([...this.players]);
  }

  clearDiceResult() {
    this.callBacks.diceResult?.(null);
  }

  // 注册投注活动回调（用于倒计时重置）
  onBetActivity(callBack: Function) {
    this.betActivityCallBacks.push(callBack);
  }

  onBetModalChange(callBack: (playerId: number, isOpen: boolean) => void) {
    this.callBacks.betModalChange = callBack;
  }

  notifyBetModalChange(playerId: number, isOpen: boolean) {
    this.callBacks.betModalChange?.(playerId, isOpen);
  }

  // 通知所有投注活动监听者
  private notifyBetActivity() {
    this.betActivityCallBacks.forEach(cb => cb());
  }

  // 检查是否所有玩家都已下注
  allPlayersHaveBet(): boolean {
    if (this.players.length === 0) return false;
    return this.players.every(p => p.gambles && p.gambles.length > 0);
  }

  onRollComplete(value: DiceResultType) {
    // 计算骰子总点数
    const diceResult = value;
    const diceSum = value.rolls.reduce((sum, roll) => sum + roll.value, 0);
    const diceValues = value.rolls.map(roll => roll.value);
    
    // 计算玩家结果
    const updatedPlayers = this.calcPlayers(value, this.players);
    
    // 更新玩家历史记录
    const timestamp = Date.now();
    updatedPlayers.forEach(player => {
      player.history.push({
        round: this.currentRound,
        timestamp,
        gambles: [...player.gambles],
        profit: player.lastRoundProfit,
        diceResult: {
          sum: diceSum,
          values: [...diceValues]
        }
      });
    });
    
    // 保留原始玩家ID和顺序
    this.players = updatedPlayers;
    
    // 计算庄家结果
    const zhuangjiaResult = this.calcZhuangjiaResult(value);
    
    // 通知所有回调
    if (this.callBacks.diceResult) this.callBacks.diceResult(diceResult);
    if (this.callBacks.zhuangjia) this.callBacks.zhuangjia(zhuangjiaResult);
    if (this.callBacks.players) this.callBacks.players(this.players);
    
    // 清空所有玩家的下注记录
    this.clearAllPlayerGambles();
    
    // 重置游戏状态并增加回合数
    this.setGameState('result');
    this.currentRound++;
  }

  // 清空所有玩家的下注记录，但保留上局结果
  clearAllPlayerGambles() {
    this.players.forEach(player => {
      // clearGambles方法会自动保存上局结果
      player.clearGambles();
    });
    this.notifyTablePlayersChanged();
  }

  calcZhuangjiaResult(value: DiceResultType) {
    // 计算庄家结果
    return {
      ...this.zhuangjia,
      diceValue: value
    };
  }

  // 更新庄家资金
  updateZhuangjiaMoney(amount: number) {
    this.zhuangjia.money += amount;
  }

  calcPlayers(value: DiceResultType, players: Player[]): Player[] {
    /**
     * 根据value和每个玩家的下注计算每个玩家的输赢情况,更新玩家状态
     * 返回一个数组，数组中每个元素包含玩家
     */
    const diceSum = value.rolls.reduce((sum, roll) => sum + roll.value, 0);
    const diceValues = value.rolls.map(roll => roll.value);
    
    return players.map(player => {
      const updatedPlayer = new Player(
        player.name, 
        player.money, 
        player.id, 
        player.gambles,
        player.lastRoundGambles,
        player.lastRoundProfit
      );
      updatedPlayer.history = [...player.history];
      
      // 处理每个玩家的所有投注
      let totalProfit = 0; // 记录本局总盈亏
      
      if (updatedPlayer.gambles && updatedPlayer.gambles.length > 0) {
        updatedPlayer.gambles = updatedPlayer.gambles.map(gamble => {
          // 根据不同的投注规则判断输赢
          let isWin = false;
          
          switch (gamble.rule_id) {
            case 'big':
              isWin = diceSum >= 11 && diceSum <= 17;
              break;
            case 'small':
              isWin = diceSum >= 4 && diceSum <= 10;
              break;
            case 'pair':
              // 检查是否有至少两个骰子点数相同
              isWin = new Set(diceValues).size < diceValues.length;
              break;
            case 'specific_pair':
              // 检查是否有至少两个指定点数的骰子
              const specificNumber = parseInt(gamble.name.charAt(0));
              isWin = diceValues.filter(v => v === specificNumber).length >= 2;
              break;
            case 'straight':
              // 检查是否是顺子
              const sortedValues = [...diceValues].sort((a, b) => a - b);
              isWin = sortedValues[2] === sortedValues[1] + 1 && sortedValues[1] === sortedValues[0] + 1;
              break;
            case 'triple':
              // 检查是否三个骰子点数相同
              isWin = new Set(diceValues).size === 1;
              break;
            case 'sum_4_17':
              isWin = diceSum === 4 || diceSum === 17;
              break;
            case 'sum_5_16':
              isWin = diceSum === 5 || diceSum === 16;
              break;
            case 'sum_6_15':
              isWin = diceSum === 6 || diceSum === 15;
              break;
            case 'sum_7_14':
              isWin = diceSum === 7 || diceSum === 14;
              break;
            case 'sum_8_13':
              isWin = diceSum === 8 || diceSum === 13;
              break;
            case 'sum_9_11':
              isWin = diceSum === 9 || diceSum === 11;
              break;
            case 'sum_10_12':
              isWin = diceSum === 10 || diceSum === 12;
              break;
            default:
              isWin = false;
          }
          
          // 更新投注结果和玩家资金
          const result = isWin ? 'win' : 'lose';
          
          // 计算本次投注的盈亏
          let profit = 0;
          if (isWin) {
            // 赢钱 = 下注金额 * 赔率
            profit = gamble.bet * gamble.odds;
            updatedPlayer.money += profit;
            // 庄家输钱
            this.updateZhuangjiaMoney(-profit);
          } else {
            // 输钱 = 下注金额
            profit = -gamble.bet;
            updatedPlayer.money -= gamble.bet;
            // 庄家赢钱
            this.updateZhuangjiaMoney(gamble.bet);
          }
          
          // 累计总盈亏
          totalProfit += profit;
          
          // 添加骰子结果信息
          const diceResult = {
            sum: diceSum,
            values: [...diceValues]
          };
          
          return {
            ...gamble,
            result: result,
            profit: profit,
            diceResult: diceResult
          };
        });
        
      }

      updatedPlayer.setLastRoundProfit(totalProfit);
      
      return updatedPlayer;
    });
  }

  onBet(player_id: string | number, gamble: any) {
    if (this.gameState !== 'betting') {
      console.warn('当前已停止下注');
      return false;
    }

    // 确保player_id是数字类型
    const id = typeof player_id === 'string' ? parseInt(player_id) : player_id;
    
    // 严格匹配玩家ID，确保类型一致
    let player = this.players.find((player: Player) => 
      player.id !== undefined && Number(player.id) === Number(id)
    );
    
    if (player) {
      // 计算当前玩家总下注金额
      const totalBetAmount = player.gambles.reduce((sum, g) => sum + g.bet, 0);
      
      // 检查玩家余额是否足够
      if (player.money - totalBetAmount - gamble.bet < 0) {
        console.error(`玩家${player.name}余额不足，无法下注`);
        return false;
      }
      
      player.onAddGamble(gamble);
      this.notifyBetActivity();
      this.notifyTablePlayersChanged();
      return true;
    } else {
      console.error(`找不到ID为${id}的玩家，当前玩家列表:`, 
        this.players.map(p => ({id: p.id, name: p.name})));
      return false;
    }
  }
  
  // 处理玩家注资
  onDeposit(player_id: string | number, amount: number) {
    // 确保player_id是数字类型
    const id = typeof player_id === 'string' ? parseInt(player_id) : player_id;
    
    // 严格匹配玩家ID，确保类型一致
    let player = this.players.find((player: Player) => 
      player.id !== undefined && Number(player.id) === Number(id)
    );
    
    if (player) {
      // 增加玩家资金
      player.money += amount;
      this.notifyTablePlayersChanged();
      console.log(`玩家${player.name}成功注资${amount}元，当前余额：${player.money}元`);
      return true;
    } else {
      console.error(`找不到ID为${id}的玩家，无法注资`);
      return false;
    }
  }
}

export interface DiceResultType {
  qty: number;
  modifier: number;
  sides: number;

  id: number;
  value: number;
  rolls: RollType[];
}

interface RollType {
  "sides": number;
  "dieType": string;
  "groupId": number;
  "rollId": number;
  "theme": string;
  "themeColor": string;
  "value": number;
}
