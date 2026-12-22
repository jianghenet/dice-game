import { useEffect, useState } from "react";

export const RESULT_DISPLAY_SECONDS = 8;

export function DiceResultPage(props: any) {
  const { diceResult } = props;
  const [rolls, setRolls] = useState<number[]>([]);
  const [value, setValue] = useState<number>(0);
  const [textResult, setTextResult] = useState<string>('');
  const [countdown, setCountdown] = useState(RESULT_DISPLAY_SECONDS);

  useEffect(() => {
    if (!diceResult) {
      setCountdown(RESULT_DISPLAY_SECONDS);
      return;
    }

    setCountdown(RESULT_DISPLAY_SECONDS);
    setValue(diceResult?.value);
    setRolls(() => diceResult?.rolls.map((roll: any) => roll.value));
    setTextResult(diceResult?.value > 10 ? '大' : '小');

    const timer = window.setInterval(() => {
      setCountdown((current) => Math.max(current - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [diceResult]);

  if (!diceResult) {
    return null;
  }

  return (
    <div className="dice-result-card">
      <div className="dice-result-header">
        <h3 className="dice-result-title">本局结果</h3>
      </div>
      
      <div className="dice-result-content">
        <div className="dice-result-dice">
          {rolls.map((roll, index) => (
            <div key={index} className="dice-result-die">
              {roll}
            </div>
          ))}
        </div>
        
        <div className="dice-result-total">
          <span>总点数</span>
          <strong>{value}</strong>
        </div>
        
        <div className={`dice-result-badge ${textResult === '大' ? 'is-big' : 'is-small'}`}>
          {textResult}
        </div>
      </div>

      <div className="dice-result-countdown" role="timer" aria-label={`下一局开始倒计时 ${countdown} 秒`}>
        <span className="dice-result-countdown-label">下一局开始</span>
        <strong className="dice-result-countdown-number">
          {String(countdown).padStart(2, '0')}
        </strong>
        <span className="dice-result-countdown-unit">秒</span>
      </div>
    </div>
  );
};