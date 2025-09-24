import type { Player } from "../types/player";

export default function PlayersPage(props: any) {
  const { players } = props;
  
  return <div>
    <span className='players-div-title'>玩家</span>
    <div className='players-div'>
      <button>添加玩家</button>
      <table>
      <thead>
        <tr>
          <th>玩家</th>
          <th>总资金</th>
          <th>本局玩法</th>
          <th>操作</th>
        </tr>
      </thead>
      <tbody>
        {players.map((player: Player) => {
          return <PlayerTr key={player.id} name={player.name} money={player.money} />
        })}
      </tbody>
    </table>
      
    </div>
  </div>
};

function PlayerTr(props: any) {
  return <tr>
    <td>{props.name}</td>
    <td>{props.money}</td>
    <td></td>
    <td><button>下注</button></td>
  </tr>
}