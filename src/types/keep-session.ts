import { DiceGamePannel } from "./dice-game-pannel";
import { Player } from "./player";

const LOCAL_STORE_KEY = 'dice-game-storage';

export const keepSession = (game: DiceGamePannel) => {
    /**
     将游戏状态保存到本地存储localStorage中，
     保存庄家和玩家的状态，
     新增用户时保存一次，玩家每次投注时保存一次，每次投掷结果出来后保存一次
     */
    try {
        // 准备要保存的游戏数据
        const gameData = {
            players: game.players.map(player => ({
                id: player.id,
                name: player.name,
                money: player.money,
                gambles: player.gambles,
                lastRoundGambles: player.lastRoundGambles,
                lastRoundProfit: player.lastRoundProfit,
                history: player.history
            })),
            zhuangjia: game.zhuangjia,
            gameState: game.gameState,
            currentRound: game.getCurrentRound() // 使用公共方法获取当前回合数
        };
        
        // 将数据转换为JSON字符串并保存到localStorage
        localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(gameData));
        console.log('游戏状态已保存到本地存储');
    } catch (error) {
        console.error('保存游戏状态失败:', error);
    }
};

export const restoreFromSession = () => {
    /**
     * 从本地存储localStorage中恢复游戏状态，
     * 恢复庄家和玩家的状态，
     * 恢复玩家投注的状态，
     * 恢复玩家投掷结果的状态
     */
    try {
        const gameStore = localStorage.getItem(LOCAL_STORE_KEY);
        if (gameStore) {
            const game = JSON.parse(gameStore);
            const gamePannel = new DiceGamePannel();
            
            // 恢复玩家数据
            gamePannel.players = game.players.map((player: any) => { 
                const lastRoundGambles: Player["lastRoundGambles"] = player.lastRoundGambles || [];
                const restoredPlayer = new Player(
                    player.name, 
                    player.money,  
                    player.id,
                    player.gambles || [], // 恢复当前投注
                    lastRoundGambles,
                    lastRoundGambles.length > 0 ? player.lastRoundProfit || 0 : 0
                );
                
                // 恢复历史记录
                if (player.history && Array.isArray(player.history)) {
                    restoredPlayer.history = player.history.map((entry: Player["history"][number]) => {
                        const gambles = Array.isArray(entry.gambles) ? entry.gambles : [];
                        return gambles.length > 0 ? entry : { ...entry, gambles, profit: 0 };
                    });
                }
                
                return restoredPlayer;
            });
            
            // 恢复庄家数据
            gamePannel.zhuangjia = game.zhuangjia;
            
            // 恢复游戏状态
            if (game.gameState) {
                gamePannel.setGameState(game.gameState);
            }
            
            // 恢复当前回合
            if (game.currentRound) {
                gamePannel.setCurrentRound(game.currentRound); // 使用公共方法设置当前回合数
            }
            
            console.log('游戏状态已从本地存储恢复');
            return gamePannel;
        }
        return null;
    } catch (error) {
        console.error('恢复游戏状态失败:', error);
        return null;
    }
};